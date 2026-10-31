import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { and, eq, sql } from 'drizzle-orm'
import { db } from '../db/client'
import { EXPERIENCE, TRAINING_PLACES, plans, userProfile } from '../db/schema'
import { ACTIVITY_LEVELS, GOALS, plausibleBirthDate } from '../../shared/energy'
import { activePlan } from '../plans'
import { profileSnapshot, serverToday } from '../profile'

const USER_ID = 1
const optText = z.string().trim().max(2000).nullish().transform((v) => v || null)

const profileInput = z.object({
  birthDate: z.string().refine((d) => plausibleBirthDate(d, serverToday()), 'birth_date_implausible'),
  sex: z.enum(['m', 'f']),
  heightCm: z.number().min(100).max(250),
  activityLevel: z.enum(ACTIVITY_LEVELS),
  goal: z.enum(GOALS),
  rateKgPerWeek: z.number().min(0).max(2).nullish(),
  targetWeightKg: z.number().min(30).max(300).nullish(),
  excludedFoods: optText,
  foodPreferences: optText,
  nutritionNotes: optText,
  experience: z.enum(EXPERIENCE),
  trainingDaysPerWeek: z.number().int().min(0).max(7),
  sessionMinutes: z.number().int().min(10).max(240),
  trainingPlaces: z.array(z.enum(TRAINING_PLACES)),
  equipmentByPlace: z.object({
    casa: z.array(z.string().trim().min(1)).max(50).optional(),
    aperto: z.array(z.string().trim().min(1)).max(50).optional(),
  }),
  injuries: optText,
  trainingNotes: optText,
})

export const profileRoutes = new Hono()
  .get('/', (c) => c.json(profileSnapshot()))
  .put('/', zValidator('json', profileInput), (c) => {
    const input = c.req.valid('json')
    db.insert(userProfile)
      .values({ ...input, userId: USER_ID })
      .onConflictDoUpdate({ target: userProfile.userId, set: { ...input, updatedAt: sql`(unixepoch())` } })
      .run()
    return c.json(profileSnapshot(), 200)
  })
  // Copy the computed targets into the active plan, or start a plan from them.
  .post('/apply-targets', (c) => {
    const { targets } = profileSnapshot()
    if (!targets) return c.json({ error: 'profile_incomplete' }, 400)
    const values = {
      kcalTarget: targets.kcalTarget,
      proteinTarget: targets.protein,
      carbsTarget: targets.carbs,
      fatTarget: targets.fat,
    }
    const active = activePlan()
    if (active) {
      db.update(plans)
        .set({ ...values, updatedAt: sql`(unixepoch())` })
        .where(and(eq(plans.userId, USER_ID), eq(plans.id, active.id)))
        .run()
      return c.json({ planId: active.id, created: false }, 200)
    }
    const row = db
      .insert(plans)
      .values({ ...values, userId: USER_ID, name: 'Piano dal profilo', isActive: true })
      .returning()
      .get()
    return c.json({ planId: row.id, created: true }, 200)
  })
