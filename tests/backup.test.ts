import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Database } from 'bun:sqlite'
import { backupNow, decrypt, encrypt, LOCAL_KEEP, type Remote } from '../src/server/backup'

let dir: string
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'ht-backup-'))
  process.env.BACKUP_DIR = dir
})
afterAll(() => {
  delete process.env.BACKUP_DIR
  rmSync(dir, { recursive: true, force: true })
})

function fakeRemote() {
  const files = new Map<string, { data: Uint8Array; at: Date }>()
  const remote = {
    write: async (key: string, data: Uint8Array) => {
      files.set(key, { data: new Uint8Array(data), at: new Date() })
      return data.length
    },
    list: async () => ({ contents: [...files].map(([key, f]) => ({ key, size: f.data.length, lastModified: f.at.toISOString() })) }),
    delete: async (key: string) => void files.delete(key),
    file: (key: string) => ({ arrayBuffer: async () => files.get(key)!.data.buffer }),
  } as unknown as Remote
  return { remote, files }
}

describe('backup', () => {
  test('encrypt/decrypt round trip, wrong key fails', () => {
    const plain = new TextEncoder().encode('SQLite format 3\0 data data data')
    const enc = encrypt(plain, 'segreto')
    expect(Buffer.from(enc).includes(Buffer.from('data data'))).toBe(false)
    expect(Buffer.from(decrypt(enc, 'segreto')).equals(Buffer.from(plain))).toBe(true)
    expect(() => decrypt(enc, 'sbagliato')).toThrow()
  })

  test('local copy is a readable database, keeps the last 14, leaves manual copies alone', async () => {
    writeFileSync(join(dir, 'health.backup-manuale.sqlite'), 'x')
    for (let i = 0; i < LOCAL_KEEP + 3; i++) await backupNow({ now: new Date(2026, 10, 1 + i, 3, 30), remote: null })
    const files = readdirSync(dir)
    expect(files.filter((f) => f.startsWith('health-auto-')).length).toBe(LOCAL_KEEP)
    expect(files).toContain('health.backup-manuale.sqlite')
    expect(files).not.toContain('health-auto-20261101-0330.sqlite')
    const copy = new Database(join(dir, 'health-auto-20261117-0330.sqlite'), { readonly: true })
    expect((copy.query("select count(*) as n from sqlite_master where name = 'diary_entries'").get() as { n: number }).n).toBe(1)
    copy.close()
  })

  test('off-site copy is encrypted and decrypts to the local copy; old ones are pruned', async () => {
    const { remote, files } = fakeRemote()
    files.set('health-tracker/old.sqlite.gz.enc', { data: new Uint8Array([1]), at: new Date(2026, 8, 1) })
    const r = await backupNow({ now: new Date(2026, 10, 20, 3, 30), remote, passphrase: 'k' })
    expect(r.error).toBeNull()
    expect(r.remote).toBe('health-tracker/health-auto-20261120-0330.sqlite.gz.enc')
    expect(files.has('health-tracker/old.sqlite.gz.enc')).toBe(false)
    const restored = decrypt(files.get(r.remote!)!.data, 'k')
    expect(Buffer.from(restored).equals(readFileSync(join(dir, r.local)))).toBe(true)
  })

  test('an off-site failure keeps the local copy and reports the error', async () => {
    const remote = {
      write: async () => {
        throw new Error('rete giù')
      },
    } as unknown as Remote
    const r = await backupNow({ now: new Date(2026, 10, 21, 3, 30), remote, passphrase: 'k' })
    expect(r.error).toBe('rete giù')
    expect(r.remote).toBeNull()
    expect(readdirSync(dir)).toContain(r.local)
  })
})
