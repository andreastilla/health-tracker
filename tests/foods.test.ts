import { afterEach, describe, expect, test } from 'bun:test'
import { app } from '@/server/app'
import { db } from '@/server/db/client'
import { products } from '@/server/db/schema'

const json = async <T,>(r: Response | Promise<Response>) => (await (await r).json()) as T

afterEach(() => {
  db.delete(products).run()
})

describe('foods API', () => {
  test('search ignores case and accents, names starting with the query first', async () => {
    const hits = await json<{ id: string; name: string }[]>(app.request('/api/foods?q=pollo'))
    expect(hits[0]?.name).toBe('Petto di pollo')
    const avena = await json<{ name: string }[]>(app.request('/api/foods?q=FIOCCHI D'))
    expect(avena.some((h) => h.name === 'Fiocchi d’avena')).toBe(true)
  })

  test('a food becomes a product once, then the same product is reused', async () => {
    const a = await json<{ id: number; name: string; kcal: number; pieceLabel: string | null }>(app.request('/api/foods/uova/product', { method: 'POST' }))
    expect(a).toMatchObject({ name: 'Uova', kcal: 128, pieceLabel: 'uovo' })
    const b = await json<{ id: number }>(app.request('/api/foods/uova/product', { method: 'POST' }))
    expect(b.id).toBe(a.id)
    expect((await app.request('/api/foods/nope/product', { method: 'POST' })).status).toBe(404)
  })
})
