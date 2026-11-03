import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { and, desc, eq, sql } from 'drizzle-orm'
import { db } from '../db/client'
import { aiProposals, coachMessages } from '../db/schema'
import { profileSnapshot } from '../profile'
import { CoachError, coachConfig, isCoachEnabled } from '../coach/llm'
import { estimateMeal } from '../coach/estimate'
import { approve, getProposal, retryProposal, startProposal } from '../coach/proposals'
import { reviewFacts } from '../coach/review'
import { COACH_LIMITS, chatToday, coachBusy, estimatesToday, expireStale, proposalBlock, proposalsToday } from '../coach/limits'
import { listMessages, runAction, sendMessage } from '../coach/chat'

const USER_ID = 1
const idParam = z.object({ id: z.coerce.number().int().positive() })
const KINDS = ['piano_alimentare', 'scheda'] as const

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
  // Estimate a described meal ("Descrivi" in Fuori piano). Counts against the chat's daily cap.
  .post('/estimate', zValidator('json', z.object({ text: z.string().trim().min(3).max(1000) })), async (c) => {
    if (!isCoachEnabled()) return c.json({ error: 'coach_disabled' }, 503)
    if (chatToday() + estimatesToday() >= COACH_LIMITS.chatPerDay) return c.json({ error: 'coach_chat_limit' }, 429)
    try {
      return c.json(await estimateMeal(c.req.valid('json').text), 200)
    } catch (e) {
      if (e instanceof CoachError) return c.json({ error: e.message }, 502)
      throw e
    }
  })
  .get('/status', (c) => {
    const { profile, targets } = profileSnapshot()
    const lastReview = db
      .select({ at: aiProposals.createdAt })
      .from(aiProposals)
      .where(and(eq(aiProposals.userId, USER_ID), eq(aiProposals.origin, 'revisione')))
      .orderBy(desc(aiProposals.id))
      .get()
    return c.json({
      enabled: isCoachEnabled(),
      model: coachConfig().model,
      planModel: coachConfig().planModel,
      hasProfile: !!profile,
      hasTargets: !!targets,
      lastReviewAt: lastReview?.at ?? null,
      busy: coachBusy(),
      proposalsLeftToday: Math.max(0, COACH_LIMITS.proposalsPerDay - proposalsToday()),
    })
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
    const blocked = proposalBlock()
    if (blocked) return c.json({ error: blocked }, 429)
    const { kind, request } = c.req.valid('json')
    return c.json(startProposal(kind, request || null), 202)
  })
  .post('/proposals/:id/approve', zValidator('param', idParam), (c) => {
    const p = getProposal(c.req.valid('param').id)
    if (!p) return c.json({ error: 'not_found' }, 404)
    if (p.status !== 'bozza') return c.json({ error: 'not_a_draft' }, 409)
    return c.json({ appliedId: approve(p), kind: p.kind }, 200)
  })
  // A draft that failed (provider error, timeout, unusable reply): ask again, within the limits.
  .post('/proposals/:id/retry', zValidator('param', idParam), (c) => {
    if (!isCoachEnabled()) return c.json({ error: 'coach_disabled' }, 503)
    const p = getProposal(c.req.valid('param').id)
    if (!p) return c.json({ error: 'not_found' }, 404)
    if (p.status !== 'errore') return c.json({ error: 'not_failed' }, 409)
    const blocked = proposalBlock()
    if (blocked) return c.json({ error: blocked }, 429)
    return c.json(retryProposal(p), 202)
  })
  .post('/proposals/:id/discard', zValidator('param', idParam), (c) => {
    const p = getProposal(c.req.valid('param').id)
    if (!p) return c.json({ error: 'not_found' }, 404)
    db.update(aiProposals)
      .set({ status: 'scartata', updatedAt: sql`(unixepoch())` })
      .where(eq(aiProposals.id, p.id))
      .run()
    return c.json({ ok: true }, 200)
  })

  // --- weekly review: facts computed by the app, then drafts from the coach
  .get('/review', (c) => c.json(reviewFacts()))
  .post('/review', zValidator('json', z.object({ kinds: z.array(z.enum(KINDS)).min(1), request: z.string().trim().max(1000).nullish() })), (c) => {
    if (!isCoachEnabled()) return c.json({ error: 'coach_disabled' }, 503)
    if (!profileSnapshot().targets) return c.json({ error: 'profile_incomplete' }, 400)
    const { kinds, request } = c.req.valid('json')
    const blocked = proposalBlock(new Set(kinds).size)
    if (blocked) return c.json({ error: blocked }, 429)
    const facts = reviewFacts()
    return c.json(
      [...new Set(kinds)].map((k) => startProposal(k, request || null, 'revisione', facts)),
      202,
    )
  })

  // --- chat
  .get('/chat', (c) => c.json(listMessages()))
  .post('/chat', zValidator('json', z.object({ message: z.string().trim().min(1).max(2000) })), async (c) => {
    if (!isCoachEnabled()) return c.json({ error: 'coach_disabled' }, 503)
    if (chatToday() + estimatesToday() >= COACH_LIMITS.chatPerDay) return c.json({ error: 'coach_chat_limit' }, 429)
    try {
      return c.json(await sendMessage(c.req.valid('json').message), 200)
    } catch (e) {
      return c.json({ error: (e as Error).message }, 502)
    }
  })
  // Quick actions from the chat: weekly review (plan + program) or a new plan/program from scratch.
  .post(
    '/chat/action',
    zValidator('json', z.object({ action: z.enum(['revisione', 'piano_alimentare', 'scheda']), request: z.string().trim().max(1000).nullish() })),
    (c) => {
      if (!isCoachEnabled()) return c.json({ error: 'coach_disabled' }, 503)
      if (!profileSnapshot().targets) return c.json({ error: 'profile_incomplete' }, 400)
      const { action, request } = c.req.valid('json')
      const blocked = proposalBlock(action === 'revisione' ? 2 : 1)
      if (blocked) return c.json({ error: blocked }, 429)
      return c.json(runAction(action, request || null), 202)
    },
  )
  .delete('/chat', (c) => {
    db.delete(coachMessages).where(eq(coachMessages.userId, USER_ID)).run()
    return c.json({ ok: true })
  })
