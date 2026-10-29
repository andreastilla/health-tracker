import { Database } from 'bun:sqlite'
import { mkdirSync, existsSync } from 'node:fs'
import { drizzle } from 'drizzle-orm/bun-sqlite'
import { migrate } from 'drizzle-orm/bun-sqlite/migrator'
import * as schema from './schema'

const dataDir = process.env.DATA_DIR ?? './data'
mkdirSync(dataDir, { recursive: true })

export const sqlite = new Database(`${dataDir}/health.sqlite`, { create: true })
sqlite.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')

export const db = drizzle(sqlite, { schema })

// Migrations are generated with `bun run db:generate` and applied at boot.
const migrationsFolder = new URL('../../../drizzle', import.meta.url).pathname
if (existsSync(`${migrationsFolder}/meta/_journal.json`)) {
  migrate(db, { migrationsFolder })
}
