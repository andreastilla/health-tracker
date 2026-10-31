import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { app } from '@/server/app'
import { db } from '@/server/db/client'
import { bodyWeights, diaryDays, diaryEntries, plans, products, stockItems, userProfile } from '@/server/db/schema'
import { profileSnapshot } from '@/server/profile'

const DATE = '2026-10-26' // a Monday

const req = (method: string, path: string, body?: unknown) =>
  app.request(`/api${path}`, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
const json = async <T,>(r: Response | Promise<Response>) => (await (await r).json()) as T

type Entry = { id: number; kcal: number; protein: number; quantity: number | null; stockShortfall: number; label: string }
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

const shelf = (location: string) =>
  db
    .select()
    .from(stockItems)
    .all()
    .find((s) => s.location === location)?.quantity

beforeEach(async () => {
  pasta = db.insert(products).values({ name: 'Pasta', kcal: 350, protein: 12, carbs: 70, fat: 2 }).returning().get().id
  await req('POST', '/stock/purchase', { productId: pasta, location: 'frigo', quantity: 50 })
  await req('POST', '/stock/purchase', { productId: pasta, location: 'dispensa', quantity: 500 })
})

afterEach(() => {
  for (const t of [diaryEntries, diaryDays, bodyWeights, plans, products, userProfile]) db.delete(t).run()
})

describe('diary API', () => {
  test('eating a product snapshots macros and takes from frigo first, then dispensa', async () => {
    const res = await req('POST', `/diary/day/${DATE}/entries`, { mealSlot: 'pranzo', items: [{ kind: 'product', productId: pasta, quantity: 80 }] })
    expect(res.status).toBe(201)
    const [entry] = await json<Entry[]>(res)
    expect(entry).toMatchObject({ kcal: 280, protein: 9.6, label: 'Pasta', stockShortfall: 0 })
    expect(shelf('frigo')).toBe(0)
    expect(shelf('dispensa')).toBe(470)

    // Fixing the product later does not rewrite the entry.
    db.update(products).set({ kcal: 999 }).run()
    const day = await json<Day>(req('GET', `/diary/day/${DATE}`))
    expect(day.entries[0]!.kcal).toBe(280)
  })

  test('missing stock never blocks, it is reported as shortfall', async () => {
    const [entry] = await json<Entry[]>(
      req('POST', `/diary/day/${DATE}/entries`, { mealSlot: 'cena', items: [{ kind: 'product', productId: pasta, quantity: 600 }] }),
    )
    expect(entry!.stockShortfall).toBe(50)
    expect(shelf('frigo')).toBe(0)
    expect(shelf('dispensa')).toBe(0)
  })

  test('deleting an entry restores exactly what it took', async () => {
    const [entry] = await json<Entry[]>(
      req('POST', `/diary/day/${DATE}/entries`, { mealSlot: 'cena', items: [{ kind: 'product', productId: pasta, quantity: 600 }] }),
    )
    expect((await req('DELETE', `/diary/entries/${entry!.id}`)).status).toBe(200)
    expect(shelf('frigo')).toBe(50)
    expect(shelf('dispensa')).toBe(500)
    const detail = await json<{ movements: { reason: string }[] }>(req('GET', `/stock/product/${pasta}`))
    expect(detail.movements.every((m) => m.reason === 'spesa')).toBe(true)
  })

  test('changing quantity scales the snapshot and re-takes stock', async () => {
    const [entry] = await json<Entry[]>(
      req('POST', `/diary/day/${DATE}/entries`, { mealSlot: 'pranzo', items: [{ kind: 'product', productId: pasta, quantity: 80 }] }),
    )
    const updated = await json<Entry>(req('PUT', `/diary/entries/${entry!.id}`, { quantity: 100 }))
    expect(updated).toMatchObject({ quantity: 100, kcal: 350, protein: 12 })
    expect(shelf('frigo')).toBe(0)
    expect(shelf('dispensa')).toBe(450)
  })

  test('quick entries do not touch stock and can be edited', async () => {
    const [entry] = await json<Entry[]>(
      req('POST', `/diary/day/${DATE}/entries`, { mealSlot: 'cena', items: [{ kind: 'quick', label: 'Pizza fuori', kcal: 900 }] }),
    )
    expect(shelf('frigo')).toBe(50)
    const updated = await json<Entry>(req('PUT', `/diary/entries/${entry!.id}`, { label: 'Pizza margherita', kcal: 850 }))
    expect(updated).toMatchObject({ label: 'Pizza margherita', kcal: 850 })
    expect((await req('PUT', `/diary/entries/${entry!.id}`, { quantity: 2 })).status).toBe(400)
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
