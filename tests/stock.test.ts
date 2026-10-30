import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { app } from '@/server/app'
import { db } from '@/server/db/client'
import { products, stockItems, stockMovements } from '@/server/db/schema'

let productId: number

const req = (method: string, path: string, body?: unknown) =>
  app.request(`/api/stock${path}`, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })

type Detail = { items: { location: string; quantity: number }[]; movements: { delta: number; reason: string }[] }
const detail = async () => (await (await req('GET', `/product/${productId}`)).json()) as Detail

beforeEach(() => {
  productId = db
    .insert(products)
    .values({ name: 'Yogurt greco', kcal: 97, protein: 9, carbs: 3, fat: 5, packageSize: 170 })
    .returning()
    .get().id
})

afterEach(() => {
  db.delete(products).run()
})

describe('stock API', () => {
  test('purchases accumulate per location and log a movement each', async () => {
    expect((await req('POST', '/purchase', { productId, location: 'frigo', quantity: 170 })).status).toBe(201)
    await req('POST', '/purchase', { productId, location: 'frigo', quantity: 340 })
    await req('POST', '/purchase', { productId, location: 'dispensa', quantity: 100 })

    const { items, movements } = await detail()
    expect(items.find((i) => i.location === 'frigo')?.quantity).toBe(510)
    expect(items.find((i) => i.location === 'dispensa')?.quantity).toBe(100)
    expect(movements.map((m) => m.reason)).toEqual(['spesa', 'spesa', 'spesa'])

    const list = (await (await req('GET', '')).json()) as { name: string; quantity: number }[]
    expect(list).toHaveLength(2)
    expect(list[0]).toMatchObject({ name: 'Yogurt greco' })
  })

  test('adjust sets the absolute quantity and logs the difference', async () => {
    await req('POST', '/purchase', { productId, location: 'frigo', quantity: 500 })
    const res = await req('POST', '/adjust', { productId, location: 'frigo', quantity: 320 })
    expect(await res.json()).toMatchObject({ quantity: 320 })

    // Same value again is a no-op: no extra movement.
    await req('POST', '/adjust', { productId, location: 'frigo', quantity: 320 })
    const { movements } = await detail()
    expect(movements).toHaveLength(2)
    expect(movements[0]).toMatchObject({ reason: 'rettifica', delta: -180 })
  })

  test('adjust on an empty location creates it', async () => {
    await req('POST', '/adjust', { productId, location: 'freezer', quantity: 250 })
    expect((await detail()).items).toMatchObject([{ location: 'freezer', quantity: 250 }])
  })

  test('rejects unknown products and invalid quantities', async () => {
    expect((await req('POST', '/purchase', { productId: 999999, location: 'frigo', quantity: 1 })).status).toBe(404)
    expect((await req('POST', '/purchase', { productId, location: 'frigo', quantity: 0 })).status).toBe(400)
    expect((await req('POST', '/purchase', { productId, location: 'cantina', quantity: 1 })).status).toBe(400)
    expect((await req('POST', '/adjust', { productId, location: 'frigo', quantity: -1 })).status).toBe(400)
    expect((await req('GET', '/product/999999')).status).toBe(404)
  })

  test('deleting a product removes its stock and history', async () => {
    await req('POST', '/purchase', { productId, location: 'frigo', quantity: 170 })
    db.delete(products).run()
    expect(db.select().from(stockItems).all()).toHaveLength(0)
    expect(db.select().from(stockMovements).all()).toHaveLength(0)
  })
})
