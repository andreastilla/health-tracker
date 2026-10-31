import { and, desc, eq, gte } from 'drizzle-orm'
import { db } from './db/client'
import { bodyWeights, userProfile } from './db/schema'
import { addDays } from '../shared/nutrition'
import { energyTargets } from '../shared/energy'

const USER_ID = 1

export const serverToday = () => new Date().toISOString().slice(0, 10)

export const getProfile = () => db.select().from(userProfile).where(eq(userProfile.userId, USER_ID)).get() ?? null

// Body weight for calculations: mean of the weigh-ins in the 7 days up to the latest one,
// so a single noisy morning does not move the targets.
export function currentWeight() {
  const last = db
    .select()
    .from(bodyWeights)
    .where(eq(bodyWeights.userId, USER_ID))
    .orderBy(desc(bodyWeights.date))
    .get()
  if (!last) return null
  const recent = db
    .select({ w: bodyWeights.weightKg })
    .from(bodyWeights)
    .where(and(eq(bodyWeights.userId, USER_ID), gte(bodyWeights.date, addDays(last.date, -6))))
    .all()
  const avg = recent.reduce((s, r) => s + r.w, 0) / recent.length
  return { weightKg: Math.round(avg * 10) / 10, asOf: last.date }
}

// Profile + weight + computed targets: the shared "who am I" used by the profile screen and the coach.
export function profileSnapshot(today = serverToday()) {
  const profile = getProfile()
  const weight = currentWeight()
  const targets = profile && weight ? energyTargets({ ...profile, weightKg: weight.weightKg }, today) : null
  return { profile, weight, targets }
}
