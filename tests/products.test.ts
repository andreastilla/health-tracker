import { afterEach, describe, expect, spyOn, test } from 'bun:test'
import { app } from '@/server/app'
import { db } from '@/server/db/client'
import { products } from '@/server/db/schema'

const yogurt = { name: 'Yogurt greco', brand: 'Fage', barcode: '5201054017302', kcal: 97, protein: 9, carbs: 3, fat: 5 }

const req = (method: string, path: string, body?: unknown) =>
  app.request(`/api/products${path}`, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })

afterEach(() => {
  db.delete(products).run()
})

describe('products API', () => {
  test('create, search, update, delete', async () => {
    const created = await req('POST', '', yogurt)
    expect(created.status).toBe(201)
    const { id } = (await created.json()) as { id: number }

    const found = (await (await req('GET', '?q=fage')).json()) as unknown[]
    expect(found).toHaveLength(1)

    const updated = await req('PUT', `/${id}`, { ...yogurt, kcal: 96, pieceLabel: 'vasetto', pieceSize: 170 })
    expect(await updated.json()).toMatchObject({ kcal: 96, pieceLabel: 'vasetto' })

    expect((await req('DELETE', `/${id}`)).status).toBe(200)
    expect((await req('GET', `/${id}`)).status).toBe(404)
  })

  test('rejects duplicate barcode and invalid values', async () => {
    await req('POST', '', yogurt)
    expect((await req('POST', '', yogurt)).status).toBe(409)
    expect((await req('POST', '', { ...yogurt, barcode: null, kcal: -1 })).status).toBe(400)
  })

  test('barcode lookup: local catalog wins, OFF is not called', async () => {
    const fetchSpy = spyOn(globalThis, 'fetch')
    await req('POST', '', yogurt)
    const res = (await (await req('GET', `/barcode/${yogurt.barcode}`)).json()) as { found: string }
    expect(res.found).toBe('local')
    expect(fetchSpy).not.toHaveBeenCalled()
    fetchSpy.mockRestore()
  })

  test('barcode lookup: falls back to OFF draft without saving it', async () => {
    const fetchSpy = spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ status: 1, product: { product_name: 'Pasta', nutriments: { 'energy-kcal_100g': 359 } } })),
    )
    const res = (await (await req('GET', '/barcode/8076800195057')).json()) as { found: string; draft: { kcal: number } }
    expect(res).toMatchObject({ found: 'openfoodfacts', draft: { kcal: 359 } })
    expect(db.select().from(products).all()).toHaveLength(0)
    fetchSpy.mockRestore()
  })

  test('barcode lookup: upstream failure degrades to manual entry', async () => {
    const fetchSpy = spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'))
    const res = await (await req('GET', '/barcode/8076800195057')).json()
    expect(res).toMatchObject({ found: 'none', error: 'offline' })
    fetchSpy.mockRestore()
  })
})
