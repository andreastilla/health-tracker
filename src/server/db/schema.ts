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

export const LOCATIONS = ['frigo', 'dispensa', 'freezer'] as const
export type Location = (typeof LOCATIONS)[number]

// How much of a product sits in one place. Quantity is in the product's base_unit.
export const stockItems = sqliteTable(
  'stock_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: userId(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    location: text('location', { enum: LOCATIONS }).notNull(),
    quantity: real('quantity').notNull().default(0),
    ...timestamps(),
  },
  (t) => [uniqueIndex('stock_items_user_product_location').on(t.userId, t.productId, t.location)],
)

// Append-only log of every stock change: the "what did we use, how and why".
export const stockMovements = sqliteTable(
  'stock_movements',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: userId(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    location: text('location', { enum: LOCATIONS }).notNull(),
    delta: real('delta').notNull(),
    reason: text('reason', { enum: ['spesa', 'consumo', 'rettifica'] }).notNull(),
    // Set by consumption from the diary (M4); the FK is added with the diary_entries table.
    diaryEntryId: integer('diary_entry_id'),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  },
  (t) => [index('stock_movements_user_product').on(t.userId, t.productId, t.createdAt)],
)

export type StockItem = typeof stockItems.$inferSelect
export type StockMovement = typeof stockMovements.$inferSelect
