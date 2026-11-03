import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { S3Client } from 'bun'
import { dbPath, sqlite } from './db/client'

/*
  Nightly backup. A consistent copy of the database (VACUUM INTO, safe while the app writes) goes
  to backups/ next to it, keeping the last LOCAL_KEEP. When BACKUP_S3_* is set, the same copy is
  gzipped, encrypted (AES-256-GCM, key derived from BACKUP_ENCRYPTION_KEY) and uploaded off-site
  (Cloudflare R2), keeping REMOTE_DAYS. Without the encryption key an off-site copy is useless:
  keep it in a password manager too.
*/

export const LOCAL_KEEP = 14
export const REMOTE_DAYS = 30
const PREFIX = 'health-tracker/'
const AUTO = /^health-auto-\d{8}-\d{4}\.sqlite$/
const MAGIC = Buffer.from('HTB1')

export const backupDir = () => process.env.BACKUP_DIR ?? join(dirname(dbPath), 'backups')

const stamp = (d: Date) =>
  `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`

// File layout: "HTB1" | salt (16) | iv (12) | tag (16) | ciphertext of the gzipped database.
export function encrypt(plain: Uint8Array, passphrase: string) {
  const salt = randomBytes(16)
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', scryptSync(passphrase, salt, 32), iv)
  const body = Buffer.concat([cipher.update(Bun.gzipSync(new Uint8Array(plain))), cipher.final()])
  return Buffer.concat([MAGIC, salt, iv, cipher.getAuthTag(), body])
}

export function decrypt(file: Uint8Array, passphrase: string) {
  const buf = Buffer.from(file)
  if (!buf.subarray(0, 4).equals(MAGIC)) throw new Error('Not a health-tracker backup')
  const salt = buf.subarray(4, 20)
  const iv = buf.subarray(20, 32)
  const decipher = createDecipheriv('aes-256-gcm', scryptSync(passphrase, salt, 32), iv)
  decipher.setAuthTag(buf.subarray(32, 48))
  return Bun.gunzipSync(Buffer.concat([decipher.update(buf.subarray(48)), decipher.final()]))
}

export type Remote = Pick<S3Client, 'write' | 'list' | 'delete' | 'file'>

export function remoteFromEnv(env = process.env): Remote | null {
  const { BACKUP_S3_ENDPOINT, BACKUP_S3_BUCKET, BACKUP_S3_ACCESS_KEY_ID, BACKUP_S3_SECRET_ACCESS_KEY, BACKUP_ENCRYPTION_KEY } = env
  if (!BACKUP_S3_ENDPOINT || !BACKUP_S3_BUCKET || !BACKUP_S3_ACCESS_KEY_ID || !BACKUP_S3_SECRET_ACCESS_KEY || !BACKUP_ENCRYPTION_KEY) return null
  return new S3Client({
    endpoint: BACKUP_S3_ENDPOINT,
    bucket: BACKUP_S3_BUCKET,
    accessKeyId: BACKUP_S3_ACCESS_KEY_ID,
    secretAccessKey: BACKUP_S3_SECRET_ACCESS_KEY,
    region: 'auto',
  })
}

export type BackupResult = { at: string; local: string; remote: string | null; error: string | null }
export let lastBackup: BackupResult | null = null

export async function backupNow(opts: { now?: Date; remote?: Remote | null; passphrase?: string } = {}): Promise<BackupResult> {
  const now = opts.now ?? new Date()
  const dir = backupDir()
  mkdirSync(dir, { recursive: true })
  const name = `health-auto-${stamp(now)}.sqlite`
  const local = join(dir, name)
  rmSync(local, { force: true })
  sqlite.run('VACUUM INTO ?', [local])

  // Oldest automatic copies beyond LOCAL_KEEP go; hand-made copies are never touched.
  const auto = readdirSync(dir)
    .filter((f) => AUTO.test(f))
    .sort()
  for (const f of auto.slice(0, Math.max(0, auto.length - LOCAL_KEEP))) rmSync(join(dir, f))

  let remoteKey: string | null = null
  let error: string | null = null
  const remote = opts.remote === undefined ? remoteFromEnv() : opts.remote
  const passphrase = opts.passphrase ?? process.env.BACKUP_ENCRYPTION_KEY
  if (remote && passphrase) {
    try {
      remoteKey = `${PREFIX}${name}.gz.enc`
      await remote.write(remoteKey, encrypt(readFileSync(local), passphrase))
      await pruneRemote(remote, now)
    } catch (e) {
      error = e instanceof Error ? e.message : String(e)
      remoteKey = null
    }
  }
  lastBackup = { at: now.toISOString(), local: name, remote: remoteKey, error }
  return lastBackup
}

export async function listRemote(remote: Remote) {
  const res = await remote.list({ prefix: PREFIX })
  return (res.contents ?? []).map((o) => ({ key: o.key, size: o.size ?? 0, at: o.lastModified ? new Date(o.lastModified) : null }))
}

async function pruneRemote(remote: Remote, now: Date) {
  const cutoff = now.getTime() - REMOTE_DAYS * 86_400_000
  for (const o of await listRemote(remote)) if (o.at && o.at.getTime() < cutoff) await remote.delete(o.key)
}

// The day's automatic backup, if one was already made (so a restart does not make a second one).
const doneToday = (now: Date) => {
  const dir = backupDir()
  const day = stamp(now).slice(0, 8)
  return existsSync(dir) && readdirSync(dir).some((f) => AUTO.test(f) && f.slice(12, 20) === day && statSync(join(dir, f)).size > 0)
}

// Hourly check: once a day, from BACKUP_HOUR (local time) on.
export function startBackups(hour = Number(process.env.BACKUP_HOUR ?? 3)) {
  if (dbPath === ':memory:') return
  const tick = () => {
    const now = new Date()
    if (now.getHours() < hour || doneToday(now)) return
    backupNow({ now })
      .then((r) => console.log(`backup ${r.local}${r.remote ? ` → ${r.remote}` : ''}${r.error ? ` (off-site failed: ${r.error})` : ''}`))
      .catch((e) => console.error('backup failed', e))
  }
  tick()
  setInterval(tick, 60 * 60 * 1000)
}
