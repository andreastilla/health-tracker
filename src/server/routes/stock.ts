import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { and, asc, desc, eq } from 'drizzle-orm'
import { db } from '../db/client'
import { LOCATIONS, products, stockItems, stockMovements } from '../db/schema'
import { USER_ID, applyDelta, getItem } from '../stock'

const productFields = {
  name: products.name,
  brand: products.brand,
  baseUnit: products.baseUnit,
  packageSize: products.packageSize,
  pieceLabel: products.pieceLabel,
  pieceSize: products.pieceSize,
  imageUrl: products.imageUrl,
}

const productExists = (id: number) =>
  db.select({ id: products.id }).from(products).where(and(eq(products.userId, USER_ID), eq(products.id, id))).get()

const target = { productId: z.number().int().positive(), location: z.enum(LOCATIONS) }

export const stockRoutes = new Hono()
  .get('/', (c) =>
    c.json(
      db
        .select({ ...productFields, id: stockItems.id, productId: stockItems.productId, location: stockItems.location, quantity: stockItems.quantity })
        .from(stockItems)
        .innerJoin(products, eq(products.id, stockItems.productId))
        .where(eq(stockItems.userId, USER_ID))
        .orderBy(asc(products.name))
        .all(),
    ),
  )
  .get('/product/:productId', zValidator('param', z.object({ productId: z.coerce.number().int().positive() })), (c) => {
    const { productId } = c.req.valid('param')
    const product = db
      .select({ id: products.id, ...productFields })
      .from(products)
      .where(and(eq(products.userId, USER_ID), eq(products.id, productId)))
      .get()
    if (!product) return c.json({ error: 'not_found' }, 404)
    const items = db.select().from(stockItems).where(and(eq(stockItems.userId, USER_ID), eq(stockItems.productId, productId))).all()
    const movements = db
      .select()
      .from(stockMovements)
      .where(and(eq(stockMovements.userId, USER_ID), eq(stockMovements.productId, productId)))
      .orderBy(desc(stockMovements.createdAt), desc(stockMovements.id))
      .limit(100)
      .all()
    return c.json({ product, items, movements }, 200)
  })
  // Shopping: adds to what is already there.
  .post('/purchase', zValidator('json', z.object({ ...target, quantity: z.number().positive() })), (c) => {
    const { productId, location, quantity } = c.req.valid('json')
    if (!productExists(productId)) return c.json({ error: 'not_found' }, 404)
    return c.json(db.transaction((tx) => applyDelta(tx, productId, location, quantity, 'spesa')), 201)
  })
  // Manual correction: sets the absolute quantity and logs the difference.
  .post('/adjust', zValidator('json', z.object({ ...target, quantity: z.number().min(0) })), (c) => {
    const { productId, location, quantity } = c.req.valid('json')
    if (!productExists(productId)) return c.json({ error: 'not_found' }, 404)
    const item = db.transaction((tx) => {
      const current = getItem(tx, productId, location)
      if ((current?.quantity ?? 0) === quantity) return current ?? null
      return applyDelta(tx, productId, location, quantity - (current?.quantity ?? 0), 'rettifica')
    })
    return c.json(item, 200)
  })
