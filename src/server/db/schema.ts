import { sql } from 'drizzle-orm'
import { integer, real, sqliteTable, text, uniqueIndex, index } from 'drizzle-orm/sqlite-core'

// Single user today; the column exists so going multi-user is a data change, not a rewrite.
const userId = () => integer('user_id').notNull().default(1)
const timestamps = () => ({
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
})

export const products = sqliteTable(
  'products',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: userId(),
    name: text('name').notNull(),
    brand: text('brand'),
    barcode: text('barcode'),
    source: text('source', { enum: ['openfoodfacts', 'manual'] }).notNull().default('manual'),
    baseUnit: text('base_unit', { enum: ['g', 'ml'] }).notNull().default('g'),
    // Nutrition values are per 100 base_unit.
    kcal: real('kcal').notNull(),
    protein: real('protein').notNull(),
    carbs: real('carbs').notNull(),
    fat: real('fat').notNull(),
    fiber: real('fiber'),
    sugar: real('sugar'),
    salt: real('salt'),
    pieceLabel: text('piece_label'),
    pieceSize: real('piece_size'),
    packageSize: real('package_size'),
    imageUrl: text('image_url'),
    ...timestamps(),
  },
  (t) => [uniqueIndex('products_user_barcode').on(t.userId, t.barcode), index('products_user_name').on(t.userId, t.name)],
)

export type Product = typeof products.$inferSelect
export type NewProduct = typeof products.$inferInsert
