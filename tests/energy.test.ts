import { afterEach, describe, expect, test } from 'bun:test'
import { ageOn, bmrOf, energyTargets } from '@/shared/energy'
import { app } from '@/server/app'
import { db } from '@/server/db/client'
import { bodyWeights, plans, userProfile } from '@/server/db/schema'

const me = {
  sex: 'm' as const,
  birthDate: '1990-06-15',
  heightCm: 180,
  weightKg: 80,
  activityLevel: 'sedentario' as const,
  goal: 'dimagrire' as const,
  rateKgPerWeek: 0.5,
}

describe('energy targets', () => {
  test('age and Mifflin-St Jeor', () => {
    expect(ageOn('1990-06-15', '2026-06-14')).toBe(35)
    expect(ageOn('1990-06-15', '2026-06-15')).toBe(36)
    expect(bmrOf('m', 80, 180, 36)) .toBe(1750)
    expect(bmrOf('f', 60, 165, 30)).toBe(1320.25)
  })

  test('weight loss: deficit from pace, macros from body weight', () => {
    const t = energyTargets(me, '2026-10-31')
    expect(t).toMatchObject({ age: 36, bmr: 1750, tdee: 2100, protein: 160 })
    // 2100 - 550 = 1550 < BMR 1750: raised to BMR, so the real pace drops to ~0.32 kg/week.
    expect(t).toMatchObject({ kcalTarget: 1750, rateKgPerWeek: 0.32 })
    expect(t.warnings.join()).toContain('metabolismo basale')
  })

  test('pace is capped at 1% of body weight per week', () => {
    const t = energyTargets({ ...me, activityLevel: 'molto_attivo', rateKgPerWeek: 1.5 }, '2026-10-31')
    expect(t.rateKgPerWeek).toBe(0.8)
    expect(t.kcalTarget).toBe(Math.round((1750 * 1.9 - 880) / 10) * 10)
  })

  test('surplus is capped at +15%', () => {
    const t = energyTargets({ ...me, goal: 'massa', rateKgPerWeek: 1 }, '2026-10-31')
    expect(t.dailyDelta).toBe(315)
    expect(t.kcalTarget).toBe(2420)
  })

  test('macros add up to the target', () => {
    const t = energyTargets({ ...me, goal: 'mantenere', activityLevel: 'moderato' }, '2026-10-31')
    expect(Math.abs(t.protein * 4 + t.carbs * 4 + t.fat * 9 - t.kcalTarget)).toBeLessThan(10)
  })
})

const req = (method: string, path: string, body?: unknown) =>
  app.request(`/api/profile${path}`, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })

const profile = {
  birthDate: '1990-06-15',
  sex: 'm',
  heightCm: 180,
  activityLevel: 'moderato',
  goal: 'dimagrire',
  rateKgPerWeek: 0.5,
  experience: 'intermedio',
  trainingDaysPerWeek: 4,
  sessionMinutes: 60,
  trainingPlaces: ['palestra', 'aperto'],
  equipmentByPlace: { casa: ['bilanciere', 'manubri'] },
  excludedFoods: 'lattosio',
}

afterEach(() => {
  for (const t of [userProfile, bodyWeights, plans]) db.delete(t).run()
})

describe('profile API', () => {
  test('targets appear once profile and a weigh-in exist, then apply to a new plan', async () => {
    expect((await req('PUT', '', profile)).status).toBe(200)
    let snap = (await (await req('GET', '')).json()) as { targets: unknown; profile: { equipmentByPlace: { casa: string[] } } }
    expect(snap.targets).toBeNull()
    expect(snap.profile.equipmentByPlace.casa).toEqual(['bilanciere', 'manubri'])
    expect((await req('POST', '/apply-targets')).status).toBe(400)

    db.insert(bodyWeights).values([
      { date: '2026-10-20', weightKg: 90 },
      { date: '2026-10-29', weightKg: 80.4 },
      { date: '2026-10-30', weightKg: 79.6 },
    ]).run()
    snap = (await (await req('GET', '')).json()) as { targets: { kcalTarget: number }; weight: { weightKg: number } } & typeof snap
    // Only weigh-ins within 7 days of the latest one count.
    expect((snap as unknown as { weight: { weightKg: number } }).weight.weightKg).toBe(80)

    const applied = (await (await req('POST', '/apply-targets')).json()) as { created: boolean }
    expect(applied.created).toBe(true)
    const plan = db.select().from(plans).get()!
    expect(plan.isActive).toBe(true)
    expect(plan.kcalTarget).toBe((snap.targets as { kcalTarget: number }).kcalTarget)
  })

  test('validation', async () => {
    expect((await req('PUT', '', { ...profile, heightCm: 20 })).status).toBe(400)
    expect((await req('PUT', '', { ...profile, trainingPlaces: ['spiaggia'] })).status).toBe(400)
  })
})

import { plausibleBirthDate } from '@/shared/energy'

describe('birth date', () => {
  test('rejects the iOS default (today) and absurd years', () => {
    expect(plausibleBirthDate('2026-10-31', '2026-10-31')).toBe(false)
    expect(plausibleBirthDate('1900-01-01', '2026-10-31')).toBe(false)
    expect(plausibleBirthDate('2001-09-11', '2026-10-31')).toBe(true)
    expect(plausibleBirthDate('', '2026-10-31')).toBe(false)
  })
})
