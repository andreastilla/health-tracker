import { Hono } from 'hono'
import { sqlite } from './db/client'
import { productRoutes } from './routes/products'
import { stockRoutes } from './routes/stock'

const api = new Hono()
  .get('/health', (c) => {
    const row = sqlite.query('select 1 as ok').get() as { ok: number }
    return c.json({ status: 'ok', db: row.ok === 1 })
  })
  .route('/products', productRoutes)
  .route('/stock', stockRoutes)

export const app = new Hono().route('/api', api)

// Imported by the web client for end-to-end types (Hono RPC).
export type AppType = typeof app
