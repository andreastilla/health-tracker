// Downloads the two photos (start/end position) of every catalog exercise that has `media`, from
// free-exercise-db (public domain, github.com/yuhonas/free-exercise-db), shrunk to 600 px wide
// JPEGs in public/exercises/<media>/. Run once after adding media ids: `bun scripts/exercise-images.ts`.
// Needs macOS `sips` for resizing.
import { $ } from 'bun'
import { existsSync, mkdirSync } from 'node:fs'
import { readFileSync } from 'node:fs'

const BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises'
const seed = readFileSync(new URL('../src/server/exercise-seed.ts', import.meta.url), 'utf8')
const ids = [...seed.matchAll(/media: '([^']+)'/g)].map((m) => m[1]!)

for (const id of ids) {
  const dir = new URL(`../public/exercises/${id}/`, import.meta.url).pathname
  mkdirSync(dir, { recursive: true })
  for (const frame of [0, 1]) {
    const file = `${dir}${frame}.jpg`
    if (existsSync(file)) continue
    const res = await fetch(`${BASE}/${id}/${frame}.jpg`)
    if (!res.ok) throw new Error(`${id}/${frame}.jpg: HTTP ${res.status}`)
    await Bun.write(file, res)
    await $`sips -Z 600 -s format jpeg -s formatOptions 70 ${file} --out ${file}`.quiet()
  }
  console.log('ok', id)
}
