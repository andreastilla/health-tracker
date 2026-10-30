import { and, asc, eq, sql } from 'drizzle-orm'
import { db } from './db/client'
import { LOCATIONS, stockItems, stockMovements, type Location } from './db/schema'

export const USER_ID = 1

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]
type Reason = (typeof stockMovements.$inferInsert)['reason']

export const getItem = (tx: Tx, productId: number, location: Location) =>
  tx
    .select()
    .from(stockItems)
    .where(and(eq(stockItems.userId, USER_ID), eq(stockItems.productId, productId), eq(stockItems.location, location)))
    .get()

// Change a shelf's quantity without logging (never below 0).
const bump = (tx: Tx, productId: number, location: Location, delta: number) =>
  tx
    .insert(stockItems)
    .values({ userId: USER_ID, productId, location, quantity: Math.max(0, delta) })
    .onConflictDoUpdate({
      target: [stockItems.userId, stockItems.productId, stockItems.location],
      set: { quantity: sql`max(0, ${stockItems.quantity} + ${delta})`, updatedAt: sql`(unixepoch())` },
    })
    .returning()
    .get()

// Every logged stock change goes through here, so the item and its movement never drift apart.
export function applyDelta(tx: Tx, productId: number, location: Location, delta: number, reason: Reason, diaryEntryId?: number) {
  const item = bump(tx, productId, location, delta)
  tx.insert(stockMovements).values({ userId: USER_ID, productId, location, delta, reason, diaryEntryId }).run()
  return item
}

/**
 * Eat `quantity` of a product: take it from frigo, then dispensa, then freezer.
 * Never blocks: whatever is missing is returned as the shortfall ("stock non allineato").
 */
export function consume(tx: Tx, productId: number, quantity: number, diaryEntryId: number) {
  const shelves = tx
    .select()
    .from(stockItems)
    .where(and(eq(stockItems.userId, USER_ID), eq(stockItems.productId, productId)))
    .all()
    .sort((a, b) => LOCATIONS.indexOf(a.location) - LOCATIONS.indexOf(b.location))
  let left = quantity
  for (const shelf of shelves) {
    if (left <= 0) break
    const take = Math.min(shelf.quantity, left)
    if (take <= 0) continue
    applyDelta(tx, productId, shelf.location, -take, 'consumo', diaryEntryId)
    left -= take
  }
  return Math.round(left * 10) / 10
}

// Undo what a diary entry took: put it back on the same shelves and drop its movements.
export function restore(tx: Tx, diaryEntryId: number) {
  const taken = tx
    .select()
    .from(stockMovements)
    .where(and(eq(stockMovements.userId, USER_ID), eq(stockMovements.diaryEntryId, diaryEntryId)))
    .orderBy(asc(stockMovements.id))
    .all()
  for (const m of taken) bump(tx, m.productId, m.location, -m.delta)
  tx.delete(stockMovements).where(eq(stockMovements.diaryEntryId, diaryEntryId)).run()
}
