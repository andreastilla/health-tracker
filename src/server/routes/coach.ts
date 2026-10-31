import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { and, desc, eq, lt, sql } from 'drizzle-orm'
import { db } from '../db/client'
import { aiProposals } from '../db/schema'
import { profileSnapshot } from '../profile'
import { coachConfig, isCoachEnabled } from '../coach/llm'
import { approve, getProposal, startProposal } from '../coach/proposals'

const USER_ID = 1
const idParam = z.object({ id: z.coerce.number().int().positive() })
const KINDS = ['piano_alimentare', 'scheda'] as const

// A generation that never came back (server restart, provider hang) should not spin forever.
const expireStale = () =>
  db
    .update(aiProposals)
    .set({ status: 'errore', error: 'Tempo scaduto', updatedAt: sql`(unixepoch())` })
    .where(and(eq(aiProposals.status, 'in_corso'), lt(aiProposals.createdAt, sql`(unixepoch() - 900)`)))
    .run()

// Light rows for lists: no prompt or raw reply.
const listFields = {
  id: aiProposals.id,
  kind: aiProposals.kind,
  origin: aiProposals.origin,
  status: aiProposals.status,
  model: aiProposals.model,
  request: aiProposals.request,
  error: aiProposals.error,
  appliedId: aiProposals.appliedId,
  createdAt: aiProposals.createdAt,
}

export const coachRoutes = new Hono()
  .get('/status', (c) => {
    const { profile, targets } = profileSnapshot()
    return c.json({ enabled: isCoachEnabled(), model: coachConfig().model, hasProfile: !!profile, hasTargets: !!targets })
  })
  .get('/proposals', (c) => {
    expireStale()
    return c.json(db.select(listFields).from(aiProposals).where(eq(aiProposals.userId, USER_ID)).orderBy(desc(aiProposals.id)).limit(30).all())
  })
  .get('/proposals/:id', zValidator('param', idParam), (c) => {
    expireStale()
    const p = getProposal(c.req.valid('param').id)
    return p ? c.json(p, 200) : c.json({ error: 'not_found' }, 404)
  })
  .post('/proposals', zValidator('json', z.object({ kind: z.enum(KINDS), request: z.string().trim().max(1000).nullish() })), (c) => {
    if (!isCoachEnabled()) return c.json({ error: 'coach_disabled' }, 503)
    if (!profileSnapshot().targets) return c.json({ error: 'profile_incomplete' }, 400)
    const { kind, request } = c.req.valid('json')
    return c.json(startProposal(kind, request || null), 202)
  })
  .post('/proposals/:id/approve', zValidator('param', idParam), (c) => {
    const p = getProposal(c.req.valid('param').id)
    if (!p) return c.json({ error: 'not_found' }, 404)
    if (p.status !== 'bozza') return c.json({ error: 'not_a_draft' }, 409)
    return c.json({ appliedId: approve(p), kind: p.kind }, 200)
  })
  .post('/proposals/:id/discard', zValidator('param', idParam), (c) => {
    const p = getProposal(c.req.valid('param').id)
    if (!p) return c.json({ error: 'not_found' }, 404)
    db.update(aiProposals).set({ status: 'scartata', updatedAt: sql`(unixepoch())` }).where(eq(aiProposals.id, p.id)).run()
    return c.json({ ok: true }, 200)
  })
