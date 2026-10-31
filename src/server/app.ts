import { Hono } from 'hono'
import { sqlite } from './db/client'
import { productRoutes } from './routes/products'
import { stockRoutes } from './routes/stock'
import { planRoutes } from './routes/plans'
import { diaryRoutes, weightRoutes } from './routes/diary'
import { profileRoutes } from './routes/profile'
import { trainingRoutes } from './routes/training'
import { coachRoutes } from './routes/coach'
import { progressRoutes } from './routes/progress'
import { seedExercises } from './exercise-seed'

seedExercises()

const api = new Hono()
  .get('/health', (c) => {
    const row = sqlite.query('select 1 as ok').get() as { ok: number }
    return c.json({ status: 'ok', db: row.ok === 1 })
  })
  .route('/products', productRoutes)
  .route('/stock', stockRoutes)
  .route('/plans', planRoutes)
  .route('/diary', diaryRoutes)
  .route('/weights', weightRoutes)
  .route('/profile', profileRoutes)
  .route('/training', trainingRoutes)
  .route('/coach', coachRoutes)
  .route('/progress', progressRoutes)

export const app = new Hono().route('/api', api)

// Imported by the web client for end-to-end types (Hono RPC).
export type AppType = typeof app
