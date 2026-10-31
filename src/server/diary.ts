import { and, eq, isNotNull, sql } from 'drizzle-orm'
import { db } from './db/client'
import { diaryDays, workoutSessions, type Plan } from './db/schema'
import { activePlan } from './plans'
import type { Tx } from './stock'
import type { DayType } from '../shared/nutrition'

const USER_ID = 1

// Estimated training kcal for a date, from finished sessions. Null when nothing was estimated.
export function trainingKcal(date: string) {
  const row = db
    .select({ kcal: sql<number | null>`sum(${workoutSessions.kcalEst})` })
    .from(workoutSessions)
    .where(and(eq(workoutSessions.userId, USER_ID), eq(workoutSessions.date, date), isNotNull(workoutSessions.kcalEst)))
    .get()
  return row?.kcal ?? null
}

/**
 * Target of a day. Training days add the logged sessions' estimate when there is one,
 * otherwise the plan's fixed training delta.
 */
export function targetFor(plan: Plan, dayType: DayType, date: string) {
  if (dayType !== 'allenamento') return plan.kcalTarget
  return plan.kcalTarget + (trainingKcal(date) ?? plan.trainingKcalDelta)
}

// Create or refresh the day row, snapshotting the active plan's target for history.
export function touchDay(tx: Tx, date: string, dayType?: DayType) {
  const existing = tx
    .select()
    .from(diaryDays)
    .where(and(eq(diaryDays.userId, USER_ID), eq(diaryDays.date, date)))
    .get()
  const type = dayType ?? existing?.dayType ?? 'normale'
  const plan = activePlan()
  const kcalTarget = plan ? targetFor(plan, type, date) : null
  tx.insert(diaryDays)
    .values({ userId: USER_ID, date, dayType: type, kcalTarget })
    .onConflictDoUpdate({
      target: [diaryDays.userId, diaryDays.date],
      set: { dayType: type, kcalTarget, updatedAt: sql`(unixepoch())` },
    })
    .run()
}
