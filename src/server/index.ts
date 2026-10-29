import { serveStatic } from 'hono/bun'
import { app } from './app'

const port = Number(process.env.PORT ?? 3000)

if (process.env.NODE_ENV === 'production') {
  // Serve the built SPA; unknown paths fall back to index.html for client routing.
  app.use('/*', serveStatic({ root: './dist' }))
  app.get('*', serveStatic({ path: './dist/index.html' }))
}

export default { port, fetch: app.fetch }
console.log(`health-tracker listening on :${port}`)
