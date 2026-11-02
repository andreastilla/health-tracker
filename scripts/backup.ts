/*
  Backups by hand (inside the container: docker compose exec app bun scripts/backup.ts …).

    bun scripts/backup.ts                   make one now (local + off-site when configured)
    bun scripts/backup.ts list              list the off-site copies
    bun scripts/backup.ts restore KEY OUT   download and decrypt an off-site copy to OUT
    bun scripts/backup.ts decrypt FILE OUT  decrypt a downloaded .gz.enc file to OUT

  Restoring means stopping the app and putting OUT in place of health.sqlite (remove the -wal and
  -shm files next to it).
*/
import { writeFileSync } from 'node:fs'
import { backupNow, decrypt, listRemote, remoteFromEnv } from '../src/server/backup'

const [cmd, a, b] = process.argv.slice(2)
const key = process.env.BACKUP_ENCRYPTION_KEY

if (!cmd) {
  console.log(await backupNow())
} else if (cmd === 'list') {
  const remote = remoteFromEnv()
  if (!remote) throw new Error('BACKUP_S3_* / BACKUP_ENCRYPTION_KEY missing')
  for (const o of await listRemote(remote)) console.log(o.at?.toISOString() ?? '?', `${Math.round(o.size / 1024)} KB`, o.key)
} else if (cmd === 'restore' && a && b) {
  const remote = remoteFromEnv()
  if (!remote || !key) throw new Error('BACKUP_S3_* / BACKUP_ENCRYPTION_KEY missing')
  writeFileSync(b, decrypt(new Uint8Array(await remote.file(a).arrayBuffer()), key))
  console.log(`restored ${a} → ${b}`)
} else if (cmd === 'decrypt' && a && b) {
  if (!key) throw new Error('BACKUP_ENCRYPTION_KEY missing')
  writeFileSync(b, decrypt(new Uint8Array(await Bun.file(a).arrayBuffer()), key))
  console.log(`decrypted ${a} → ${b}`)
} else {
  console.error('usage: bun scripts/backup.ts [list | restore KEY OUT | decrypt FILE OUT]')
  process.exit(1)
}
process.exit(0)
