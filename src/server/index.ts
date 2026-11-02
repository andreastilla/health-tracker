import { serveStatic } from 'hono/bun'
import { app } from './app'
import { startBackups } from './backup'

const port = Number(process.env.PORT ?? 3000)

if (process.env.NODE_ENV === 'production') {
  // Serve the built SPA; unknown page paths fall back to index.html for client routing.
  app.use('/*', serveStatic({ root: './dist' }))
  // A missing file (e.g. a chunk of an older build) must 404: answering with index.html makes the
  // browser try to run HTML as JavaScript.
  app.get('*', async (c, next) => (/\.[a-z0-9]+$/i.test(c.req.path) ? c.text('Not found', 404) : next()))
  app.get('*', serveStatic({ path: './dist/index.html' }))
}

if (process.env.NODE_ENV === 'production') startBackups()

export default { port, fetch: app.fetch }
console.log(`health-tracker listening on :${port}`)
