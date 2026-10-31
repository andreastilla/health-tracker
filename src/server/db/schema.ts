import { sql } from 'drizzle-orm'
import { integer, real, sqliteTable, text, uniqueIndex, index, type AnySQLiteColumn } from 'drizzle-orm/sqlite-core'
import { MEAL_SLOTS } from '../../shared/nutrition'
import { ACTIVITY_LEVELS, GOALS } from '../../shared/energy'

const isoDate = (name: string) => text(name).notNull() // YYYY-MM-DD, local to the user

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
    // Set when the movement comes from eating a diary entry; deleting the entry restores the stock.
    diaryEntryId: integer('diary_entry_id').references((): AnySQLiteColumn => diaryEntries.id, { onDelete: 'cascade' }),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  },
  (t) => [index('stock_movements_user_product').on(t.userId, t.productId, t.createdAt)],
)

export type StockItem = typeof stockItems.$inferSelect
export type StockMovement = typeof stockMovements.$inferSelect

export const plans = sqliteTable('plans', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: userId(),
  name: text('name').notNull(),
  kcalTarget: real('kcal_target').notNull(),
  // Added on training days.
  trainingKcalDelta: real('training_kcal_delta').notNull().default(0),
  proteinTarget: real('protein_target'),
  carbsTarget: real('carbs_target'),
  fatTarget: real('fat_target'),
  // At most one active plan per user, enforced by the API.
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(false),
  ...timestamps(),
})

// Interchangeable choices for one meal slot, valid on any weekday.
export const mealOptions = sqliteTable(
  'meal_options',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: userId(),
    planId: integer('plan_id')
      .notNull()
      .references(() => plans.id, { onDelete: 'cascade' }),
    mealSlot: text('meal_slot', { enum: MEAL_SLOTS }).notNull(),
    name: text('name').notNull(),
    ...timestamps(),
  },
  (t) => [index('meal_options_plan_slot').on(t.planId, t.mealSlot)],
)

export const mealOptionItems = sqliteTable(
  'meal_option_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: userId(),
    mealOptionId: integer('meal_option_id')
      .notNull()
      .references(() => mealOptions.id, { onDelete: 'cascade' }),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    // In the product's base_unit.
    quantity: real('quantity').notNull(),
  },
  (t) => [index('meal_option_items_option').on(t.mealOptionId)],
)

// Weekly suggestion (weekday 1 = Monday): a default, never a constraint.
export const planSchedule = sqliteTable(
  'plan_schedule',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: userId(),
    planId: integer('plan_id')
      .notNull()
      .references(() => plans.id, { onDelete: 'cascade' }),
    weekday: integer('weekday').notNull(),
    mealSlot: text('meal_slot', { enum: MEAL_SLOTS }).notNull(),
    mealOptionId: integer('meal_option_id')
      .notNull()
      .references(() => mealOptions.id, { onDelete: 'cascade' }),
  },
  (t) => [uniqueIndex('plan_schedule_cell').on(t.planId, t.weekday, t.mealSlot)],
)

export type Plan = typeof plans.$inferSelect

// Core table (not nutrition-only): other modules will read it too. One weigh-in per day.
export const bodyWeights = sqliteTable(
  'body_weights',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: userId(),
    date: isoDate('date'),
    weightKg: real('weight_kg').notNull(),
    note: text('note'),
    ...timestamps(),
  },
  (t) => [uniqueIndex('body_weights_user_date').on(t.userId, t.date)],
)

export const diaryDays = sqliteTable(
  'diary_days',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: userId(),
    date: isoDate('date'),
    dayType: text('day_type', { enum: ['normale', 'allenamento'] }).notNull().default('normale'),
    // Target of the active plan, refreshed on every change to the day: history keeps it after the plan moves on.
    kcalTarget: real('kcal_target'),
    ...timestamps(),
  },
  (t) => [uniqueIndex('diary_days_user_date').on(t.userId, t.date)],
)

export const diaryEntries = sqliteTable(
  'diary_entries',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: userId(),
    date: isoDate('date'),
    mealSlot: text('meal_slot', { enum: MEAL_SLOTS }).notNull(),
    kind: text('kind', { enum: ['product', 'quick'] }).notNull(),
    productId: integer('product_id').references(() => products.id, { onDelete: 'set null' }),
    quantity: real('quantity'),
    // Product name (snapshot) or the free text of a quick entry.
    label: text('label').notNull(),
    mealOptionId: integer('meal_option_id').references(() => mealOptions.id, { onDelete: 'set null' }),
    // Snapshot at insert time: fixing a product later does not rewrite history.
    kcal: real('kcal').notNull(),
    protein: real('protein').notNull().default(0),
    carbs: real('carbs').notNull().default(0),
    fat: real('fat').notNull().default(0),
    // How much could not be taken from stock ("stock non allineato"), in base_unit.
    stockShortfall: real('stock_shortfall').notNull().default(0),
    ...timestamps(),
  },
  (t) => [index('diary_entries_user_date').on(t.userId, t.date)],
)

export type DiaryEntry = typeof diaryEntries.$inferSelect

export const EXPERIENCE = ['principiante', 'intermedio', 'avanzato'] as const
export const TRAINING_PLACES = ['palestra', 'casa', 'aperto'] as const

// Core table: who the user is and what they want. One row per user; feeds targets and the AI coach.
export const userProfile = sqliteTable('user_profile', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull().default(1).unique(),
  birthDate: text('birth_date').notNull(),
  sex: text('sex', { enum: ['m', 'f'] }).notNull(),
  heightCm: real('height_cm').notNull(),
  activityLevel: text('activity_level', { enum: ACTIVITY_LEVELS }).notNull().default('sedentario'),
  goal: text('goal', { enum: GOALS }).notNull().default('mantenere'),
  // Magnitude in kg/week; direction comes from the goal. Null = default pace for the goal.
  rateKgPerWeek: real('rate_kg_per_week'),
  targetWeightKg: real('target_weight_kg'),
  excludedFoods: text('excluded_foods'),
  foodPreferences: text('food_preferences'),
  nutritionNotes: text('nutrition_notes'),
  experience: text('experience', { enum: EXPERIENCE }).notNull().default('principiante'),
  trainingDaysPerWeek: integer('training_days_per_week').notNull().default(3),
  sessionMinutes: integer('session_minutes').notNull().default(60),
  trainingPlaces: text('training_places', { mode: 'json' }).$type<(typeof TRAINING_PLACES)[number][]>().notNull().default([]),
  equipment: text('equipment', { mode: 'json' }).$type<string[]>().notNull().default([]),
  injuries: text('injuries'),
  trainingNotes: text('training_notes'),
  ...timestamps(),
})

export type UserProfile = typeof userProfile.$inferSelect
