import { and, eq, lt, sql } from 'drizzle-orm'
import { db } from '../db/client'
import { aiCalls, aiProposals, coachMessages } from '../db/schema'

const USER_ID = 1

// Every coach call costs money: one generation at a time and a daily cap, enforced here
// (the app also disables its buttons, but the server is what actually protects the bill).
export const COACH_LIMITS = { proposalsPerDay: 10, chatPerDay: 50 } as const

// A generation that never came back (server restart, provider hang) must not block forever.
export const expireStale = () =>
  db
    .update(aiProposals)
    .set({ status: 'errore', error: 'Tempo scaduto', updatedAt: sql`(unixepoch())` })
    .where(and(eq(aiProposals.status, 'in_corso'), lt(aiProposals.createdAt, sql`(unixepoch() - 900)`)))
    .run()

export function coachBusy() {
  expireStale()
  return !!db
    .select({ id: aiProposals.id })
    .from(aiProposals)
    .where(and(eq(aiProposals.userId, USER_ID), eq(aiProposals.status, 'in_corso')))
    .get()
}

// Days are local (TZ), like serverToday().
const today = sql`date('now', 'localtime')`

export const proposalsToday = () =>
  db
    .select({ n: sql<number>`count(*)` })
    .from(aiProposals)
    .where(and(eq(aiProposals.userId, USER_ID), sql`date(${aiProposals.createdAt}, 'unixepoch', 'localtime') = ${today}`))
    .get()?.n ?? 0

export const chatToday = () =>
  db
    .select({ n: sql<number>`count(*)` })
    .from(coachMessages)
    // Only typed messages cost a model call; quick actions are counted as proposals.
    .where(
      and(
        eq(coachMessages.userId, USER_ID),
        eq(coachMessages.role, 'user'),
        eq(coachMessages.kind, 'text'),
        sql`date(${coachMessages.createdAt}, 'unixepoch', 'localtime') = ${today}`,
      ),
    )
    .get()?.n ?? 0

// Meal estimates ("Descrivi") share the chat's daily cap: both are short calls.
export const estimatesToday = () =>
  db
    .select({ n: sql<number>`count(*)` })
    .from(aiCalls)
    .where(and(eq(aiCalls.userId, USER_ID), eq(aiCalls.kind, 'stima_pasto'), sql`date(${aiCalls.createdAt}, 'unixepoch', 'localtime') = ${today}`))
    .get()?.n ?? 0

// Why a request for `count` new proposals must be refused, or null when it can go ahead.
export function proposalBlock(count = 1): 'coach_busy' | 'coach_daily_limit' | null {
  if (coachBusy()) return 'coach_busy'
  if (proposalsToday() + count > COACH_LIMITS.proposalsPerDay) return 'coach_daily_limit'
  return null
}
