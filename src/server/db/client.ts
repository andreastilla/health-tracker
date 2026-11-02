import { Database } from 'bun:sqlite'
import { mkdirSync, existsSync } from 'node:fs'
import { dirname } from 'node:path'
import { drizzle } from 'drizzle-orm/bun-sqlite'
import { migrate } from 'drizzle-orm/bun-sqlite/migrator'
import * as schema from './schema'

// DB_PATH wins (tests use ":memory:"); otherwise the file lives in DATA_DIR.
export const dbPath = process.env.DB_PATH ?? `${process.env.DATA_DIR ?? './data'}/health.sqlite`
if (dbPath !== ':memory:') mkdirSync(dirname(dbPath), { recursive: true })

export const sqlite = new Database(dbPath, { create: true })
sqlite.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')

export const db = drizzle(sqlite, { schema })
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

// Migrations are generated with `bun run db:generate` and applied at boot.
const migrationsFolder = new URL('../../../drizzle', import.meta.url).pathname
if (existsSync(`${migrationsFolder}/meta/_journal.json`)) {
  migrate(db, { migrationsFolder })
}
