import { Hono } from 'hono'
import { sqlite } from './db/client'
import { foodRoutes } from './routes/foods'
import { pushRoutes } from './routes/push'
import { planRoutes } from './routes/plans'
import { diaryRoutes, weightRoutes } from './routes/diary'
import { profileRoutes } from './routes/profile'
import { trainingRoutes } from './routes/training'
import { coachRoutes } from './routes/coach'
import { progressRoutes } from './routes/progress'
import { seedExercises } from './exercise-seed'
import { lastBackup } from './backup'

seedExercises()

const api = new Hono()
  .get('/health', (c) => {
    const row = sqlite.query('select 1 as ok').get() as { ok: number }
    return c.json({ status: 'ok', db: row.ok === 1, version: process.env.APP_VERSION ?? 'dev', backup: lastBackup })
  })
  .route('/foods', foodRoutes)
  .route('/push', pushRoutes)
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
