import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { and, asc, eq, like, or, sql } from 'drizzle-orm'
import { db } from '../db/client'
import { products } from '../db/schema'
import { lookupBarcode } from '../openfoodfacts'
import { isLabelReaderEnabled, readLabel } from '../label-reader'

const USER_ID = 1
// The client downscales photos before upload; this only guards against raw multi-MB originals.
const MAX_LABEL_BYTES = 8 * 1024 * 1024

const barcode = z.string().trim().regex(/^\d{6,14}$/)
const nonNeg = z.number().min(0)

export const productInput = z.object({
  name: z.string().trim().min(1),
  brand: z.string().trim().nullish(),
  barcode: barcode.nullish(),
  source: z.enum(['openfoodfacts', 'manual']).default('manual'),
  baseUnit: z.enum(['g', 'ml']).default('g'),
  kcal: nonNeg,
  protein: nonNeg,
  carbs: nonNeg,
  fat: nonNeg,
  fiber: nonNeg.nullish(),
  sugar: nonNeg.nullish(),
  salt: nonNeg.nullish(),
  pieceLabel: z.string().trim().nullish(),
  pieceSize: z.number().positive().nullish(),
  packageSize: z.number().positive().nullish(),
  imageUrl: z.string().url().nullish(),
})

const idParam = z.object({ id: z.coerce.number().int().positive() })
const mine = eq(products.userId, USER_ID)

const findByBarcode = (code: string) =>
  db.select().from(products).where(and(mine, eq(products.barcode, code))).get()

export const productRoutes = new Hono()
  .get('/', zValidator('query', z.object({ q: z.string().optional() })), (c) => {
    const q = c.req.valid('query').q?.trim()
    const filter = q
      ? and(mine, or(like(products.name, `%${q}%`), like(products.brand, `%${q}%`), eq(products.barcode, q)))
      : mine
    return c.json(db.select().from(products).where(filter).orderBy(asc(products.name)).limit(100).all())
  })
  // Local catalog first, then Open Food Facts. A remote hit comes back as a draft and is not saved.
  .get('/barcode/:code', zValidator('param', z.object({ code: barcode })), async (c) => {
    const { code } = c.req.valid('param')
    const local = findByBarcode(code)
    if (local) return c.json({ found: 'local' as const, product: local })
    try {
      const draft = await lookupBarcode(code)
      if (draft) return c.json({ found: 'openfoodfacts' as const, draft })
      return c.json({ found: 'none' as const, barcode: code, error: null })
    } catch (e) {
      return c.json({ found: 'none' as const, barcode: code, error: (e as Error).message })
    }
  })
  // Photo of a nutrition label -> values per 100 g/ml. Nothing is saved: the client fills the form.
  .post('/read-label', zValidator('form', z.object({ image: z.instanceof(File) })), async (c) => {
    if (!isLabelReaderEnabled()) return c.json({ error: 'label_reader_disabled' }, 503)
    const { image } = c.req.valid('form')
    if (image.size > MAX_LABEL_BYTES) return c.json({ error: 'image_too_large' }, 413)
    try {
      return c.json(await readLabel(image), 200)
    } catch (e) {
      return c.json({ error: (e as Error).message }, 502)
    }
  })
  .get('/:id', zValidator('param', idParam), (c) => {
    const row = db.select().from(products).where(and(mine, eq(products.id, c.req.valid('param').id))).get()
    return row ? c.json(row, 200) : c.json({ error: 'not_found' }, 404)
  })
  .post('/', zValidator('json', productInput), (c) => {
    const input = c.req.valid('json')
    if (input.barcode && findByBarcode(input.barcode)) return c.json({ error: 'barcode_exists' }, 409)
    const row = db.insert(products).values({ ...input, userId: USER_ID }).returning().get()
    return c.json(row, 201)
  })
  .put('/:id', zValidator('param', idParam), zValidator('json', productInput), (c) => {
    const { id } = c.req.valid('param')
    const input = c.req.valid('json')
    const clash = input.barcode ? findByBarcode(input.barcode) : undefined
    if (clash && clash.id !== id) return c.json({ error: 'barcode_exists' }, 409)
    const row = db
      .update(products)
      .set({ ...input, updatedAt: sql`(unixepoch())` })
      .where(and(mine, eq(products.id, id)))
      .returning()
      .get()
    return row ? c.json(row, 200) : c.json({ error: 'not_found' }, 404)
  })
  .delete('/:id', zValidator('param', idParam), (c) => {
    const row = db.delete(products).where(and(mine, eq(products.id, c.req.valid('param').id))).returning().get()
    return row ? c.json({ ok: true }, 200) : c.json({ error: 'not_found' }, 404)
  })
