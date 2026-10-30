import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { app } from '@/server/app'
import { db } from '@/server/db/client'
import { plans, products } from '@/server/db/schema'

const req = (method: string, path: string, body?: unknown) =>
  app.request(`/api/plans${path}`, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
const json = async <T,>(r: Response | Promise<Response>) => (await (await r).json()) as T

let pasta: number
let tonno: number

beforeEach(() => {
  pasta = db.insert(products).values({ name: 'Pasta', kcal: 350, protein: 12, carbs: 70, fat: 2 }).returning().get().id
  tonno = db.insert(products).values({ name: 'Tonno', kcal: 200, protein: 25, carbs: 0, fat: 10 }).returning().get().id
})

afterEach(() => {
  db.delete(plans).run()
  db.delete(products).run()
})

type Full = {
  plan: { id: number; isActive: boolean }
  slots: { slot: string; options: { id: number; name: string; totals: { kcal: number }; items: unknown[] }[] }[]
  schedule: { weekday: number; mealSlot: string; mealOptionId: number }[]
}

describe('plans API', () => {
  test('first plan is active; options carry computed totals', async () => {
    const plan = await json<{ id: number; isActive: boolean }>(req('POST', '', { name: 'Autunno', kcalTarget: 2000 }))
    expect(plan.isActive).toBe(true)

    const res = await req('POST', `/${plan.id}/options`, {
      mealSlot: 'pranzo',
      name: 'A — pasta e tonno',
      items: [
        { productId: pasta, quantity: 80 },
        { productId: tonno, quantity: 50 },
      ],
    })
    expect(res.status).toBe(201)

    const full = await json<Full>(req('GET', '/active'))
    const lunch = full.slots.find((s) => s.slot === 'pranzo')!.options[0]!
    expect(lunch.totals.kcal).toBe(380)
    expect(lunch.items).toHaveLength(2)
  })

  test('activate switches the single active plan; deleting it promotes another', async () => {
    const a = await json<{ id: number }>(req('POST', '', { name: 'A', kcalTarget: 2000 }))
    const b = await json<{ id: number; isActive: boolean }>(req('POST', '', { name: 'B', kcalTarget: 1800 }))
    expect(b.isActive).toBe(false)
    await req('POST', `/${b.id}/activate`)
    expect((await json<Full>(req('GET', '/active'))).plan.id).toBe(b.id)
    await req('DELETE', `/${b.id}`)
    expect((await json<Full>(req('GET', '/active'))).plan.id).toBe(a.id)
  })

  test('update items, duplicate, schedule cells', async () => {
    const plan = await json<{ id: number }>(req('POST', '', { name: 'P', kcalTarget: 2000 }))
    const opt = await json<{ id: number }>(req('POST', `/${plan.id}/options`, { mealSlot: 'cena', name: 'Tonno' }))
    await req('PUT', `/options/${opt.id}`, { name: 'Tonno e pasta', items: [{ productId: tonno, quantity: 100 }] })
    const copy = await json<{ id: number }>(req('POST', `/options/${opt.id}/duplicate`))

    expect((await req('PUT', `/${plan.id}/schedule`, { weekday: 1, mealSlot: 'cena', mealOptionId: copy.id })).status).toBe(200)
    // Overwrites the same cell.
    await req('PUT', `/${plan.id}/schedule`, { weekday: 1, mealSlot: 'cena', mealOptionId: opt.id })
    // An option of another slot is refused.
    expect((await req('PUT', `/${plan.id}/schedule`, { weekday: 2, mealSlot: 'pranzo', mealOptionId: opt.id })).status).toBe(400)

    const full = await json<Full>(req('GET', `/${plan.id}`))
    const dinners = full.slots.find((s) => s.slot === 'cena')!.options
    expect(dinners.map((o) => o.name).sort()).toEqual(['Tonno e pasta', 'Tonno e pasta (copia)'])
    expect(dinners.every((o) => o.totals.kcal === 200)).toBe(true)
    expect(full.schedule).toEqual([{ weekday: 1, mealSlot: 'cena', mealOptionId: opt.id }])

    await req('PUT', `/${plan.id}/schedule`, { weekday: 1, mealSlot: 'cena', mealOptionId: null })
    expect((await json<Full>(req('GET', `/${plan.id}`))).schedule).toEqual([])
  })

  test('validation', async () => {
    expect((await req('POST', '', { name: 'X', kcalTarget: 0 })).status).toBe(400)
    const plan = await json<{ id: number }>(req('POST', '', { name: 'P', kcalTarget: 2000 }))
    expect((await req('POST', `/${plan.id}/options`, { mealSlot: 'brunch', name: 'x' })).status).toBe(400)
    expect(
      (await req('POST', `/${plan.id}/options`, { mealSlot: 'cena', name: 'x', items: [{ productId: 999999, quantity: 1 }] })).status,
    ).toBe(400)
    expect(await json(req('GET', '/active'))).not.toBeNull()
  })
})
