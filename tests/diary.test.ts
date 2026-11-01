import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { app } from '@/server/app'
import { db } from '@/server/db/client'
import { bodyWeights, diaryDays, diaryEntries, plans, products, userProfile } from '@/server/db/schema'
import { profileSnapshot } from '@/server/profile'
import { catchUpFactor } from '@/shared/nutrition'

const DATE = '2026-10-26' // a Monday

const req = (method: string, path: string, body?: unknown) =>
  app.request(`/api${path}`, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
const json = async <T,>(r: Response | Promise<Response>) => (await (await r).json()) as T

type Entry = { id: number; kcal: number; protein: number; quantity: number | null; label: string }
type Day = {
  dayType: string
  target: { kcal: number } | null
  suggestions: Record<string, number | null>
  entries: Entry[]
  weight: { weightKg: number } | null
}

let pasta: number

// A profile with a weigh-in, so the day has a target (maintenance, moderately active, 80 kg).
const withProfile = () => {
  db.insert(userProfile).values({ birthDate: '1990-01-01', sex: 'm', heightCm: 180, activityLevel: 'moderato', goal: 'mantenere', sessionMinutes: 60 }).run()
  db.insert(bodyWeights).values({ date: '2026-10-20', weightKg: 80 }).run()
}

beforeEach(() => {
  pasta = db.insert(products).values({ name: 'Pasta', kcal: 350, protein: 12, carbs: 70, fat: 2 }).returning().get().id
})

afterEach(() => {
  for (const t of [diaryEntries, diaryDays, bodyWeights, plans, products, userProfile]) db.delete(t).run()
})

describe('diary API', () => {
  test('eating a product snapshots macros', async () => {
    const res = await req('POST', `/diary/day/${DATE}/entries`, { mealSlot: 'pranzo', items: [{ kind: 'product', productId: pasta, quantity: 80 }] })
    expect(res.status).toBe(201)
    const [entry] = await json<Entry[]>(res)
    expect(entry).toMatchObject({ kcal: 280, protein: 9.6, label: 'Pasta' })

    // Fixing the product later does not rewrite the entry.
    db.update(products).set({ kcal: 999 }).run()
    const day = await json<Day>(req('GET', `/diary/day/${DATE}`))
    expect(day.entries[0]!.kcal).toBe(280)
  })

  test('changing quantity scales the snapshot; deleting removes the entry', async () => {
    const [entry] = await json<Entry[]>(
      req('POST', `/diary/day/${DATE}/entries`, { mealSlot: 'pranzo', items: [{ kind: 'product', productId: pasta, quantity: 80 }] }),
    )
    const updated = await json<Entry>(req('PUT', `/diary/entries/${entry!.id}`, { quantity: 100 }))
    expect(updated).toMatchObject({ quantity: 100, kcal: 350, protein: 12 })
    expect((await req('DELETE', `/diary/entries/${entry!.id}`)).status).toBe(200)
    expect((await json<Day>(req('GET', `/diary/day/${DATE}`))).entries).toHaveLength(0)
  })

  test('quick entries can be edited', async () => {
    const [entry] = await json<Entry[]>(
      req('POST', `/diary/day/${DATE}/entries`, { mealSlot: 'cena', items: [{ kind: 'quick', label: 'Pizza fuori', kcal: 900 }] }),
    )
    const updated = await json<Entry>(req('PUT', `/diary/entries/${entry!.id}`, { label: 'Pizza margherita', kcal: 850 }))
    expect(updated).toMatchObject({ label: 'Pizza margherita', kcal: 850 })
    expect((await req('PUT', `/diary/entries/${entry!.id}`, { quantity: 2 })).status).toBe(400)
  })

  test('skipping a meal is kept on the day; logging that meal un-skips it', async () => {
    const skip = (mealSlot: string, skipped: boolean) => req('PUT', `/diary/day/${DATE}/skip`, { mealSlot, skipped })
    expect(await json<{ skipped: string[] }>(skip('merenda', true))).toEqual({ skipped: ['merenda'] })
    await skip('colazione', true)
    expect((await json<{ skipped: string[] }>(req('GET', `/diary/day/${DATE}`))).skipped).toEqual(['colazione', 'merenda'])
    await req('POST', `/diary/day/${DATE}/entries`, { mealSlot: 'colazione', items: [{ kind: 'quick', label: 'Caffè e cornetto', kcal: 250 }] })
    expect((await json<{ skipped: string[] }>(req('GET', `/diary/day/${DATE}`))).skipped).toEqual(['merenda'])
    expect(await json<{ skipped: string[] }>(skip('merenda', false))).toEqual({ skipped: [] })
  })

  test('catch-up factor: only with a skip, never above +40%', () => {
    expect(catchUpFactor(1500, 1200, false)).toBe(1)
    expect(catchUpFactor(1500, 1200, true)).toBe(1.25)
    expect(catchUpFactor(2000, 1000, true)).toBe(1.4)
    expect(catchUpFactor(900, 1200, true)).toBe(1)
  })

  test('day view: target follows day type, suggestion from the weekday schedule', async () => {
    withProfile()
    const base = profileSnapshot().targets!.kcalTarget
    const plan = await json<{ id: number }>(req('POST', '/plans', { name: 'P' }))
    const opt = await json<{ id: number }>(req('POST', `/plans/${plan.id}/options`, { mealSlot: 'pranzo', name: 'A' }))
    await req('PUT', `/plans/${plan.id}/schedule`, { weekday: 1, mealSlot: 'pranzo', mealOptionId: opt.id })

    let day = await json<Day>(req('GET', `/diary/day/${DATE}`))
    expect(day.target?.kcal).toBe(base)
    expect(day.suggestions.pranzo).toBe(opt.id)
    expect(day.suggestions.cena).toBeNull()

    await req('PUT', `/diary/day/${DATE}/type`, { dayType: 'allenamento' })
    day = await json<Day>(req('GET', `/diary/day/${DATE}`))
    // No session logged: a typical one of the profile (60' of weights at 80 kg = 320 kcal).
    expect(day).toMatchObject({ dayType: 'allenamento', target: { kcal: base + 320 } })
    expect(db.select().from(diaryDays).get()?.kcalTarget).toBe(base + 320)

    // Tuesday has no suggestion.
    expect((await json<Day>(req('GET', '/diary/day/2026-10-27'))).suggestions.pranzo).toBeNull()
  })

  test('validation', async () => {
    expect((await req('POST', `/diary/day/${DATE}/entries`, { mealSlot: 'pranzo', items: [] })).status).toBe(400)
    expect(
      (await req('POST', `/diary/day/${DATE}/entries`, { mealSlot: 'pranzo', items: [{ kind: 'product', productId: 999999, quantity: 1 }] })).status,
    ).toBe(400)
    expect((await req('GET', '/diary/day/26-10-2026')).status).toBe(400)
    expect((await req('DELETE', '/diary/entries/999999')).status).toBe(404)
  })
})

describe('weights API', () => {
  test('one weigh-in per day, the second overwrites', async () => {
    await req('PUT', `/weights/${DATE}`, { weightKg: 80.4 })
    await req('PUT', `/weights/${DATE}`, { weightKg: 80.1, note: 'dopo corsa' })
    await req('PUT', '/weights/2026-10-27', { weightKg: 79.9 })
    const list = await json<{ date: string; weightKg: number }[]>(req('GET', `/weights?from=${DATE}&to=2026-10-31`))
    expect(list).toEqual([
      { date: DATE, weightKg: 80.1, note: 'dopo corsa' },
      { date: '2026-10-27', weightKg: 79.9, note: null },
    ] as never)
    expect((await json<Day>(req('GET', `/diary/day/${DATE}`))).weight?.weightKg).toBe(80.1)
    expect((await req('PUT', `/weights/${DATE}`, { weightKg: 5 })).status).toBe(400)
  })
})

describe('history API', () => {
  test('sums per day with the snapshotted target', async () => {
    withProfile()
    const base = profileSnapshot().targets!.kcalTarget
    await req('POST', `/diary/day/${DATE}/entries`, {
      mealSlot: 'pranzo',
      items: [
        { kind: 'product', productId: pasta, quantity: 100 },
        { kind: 'quick', label: 'Gelato', kcal: 250, protein: 4 },
      ],
    })
    await req('POST', '/diary/day/2026-10-28/entries', { mealSlot: 'cena', items: [{ kind: 'quick', label: 'Pizza', kcal: 900 }] })
    // The target changes later (goal switched): past days keep the target they had.
    db.update(userProfile).set({ goal: 'dimagrire' }).run()
    expect(profileSnapshot().targets!.kcalTarget).not.toBe(base)

    const history = await json<{ date: string; kcal: number; protein: number; kcalTarget: number }[]>(
      req('GET', `/diary/history?from=${DATE}&to=2026-11-01`),
    )
    expect(history).toEqual([
      expect.objectContaining({ date: DATE, kcal: 600, protein: 16, kcalTarget: base }),
      expect.objectContaining({ date: '2026-10-28', kcal: 900, kcalTarget: base }),
    ])
  })})
