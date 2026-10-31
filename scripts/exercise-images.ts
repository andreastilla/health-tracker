// Downloads the two images (start/end position) of every catalog exercise that has `media`, into
// public/exercises/<media>/, shrunk to 600 px:
// - `ek-NNNN`: Everkinetic line drawings (github.com/everkinetic/data, CC BY-SA 4.0) → 0.png, 1.png
// - anything else: free-exercise-db photos (github.com/yuhonas/free-exercise-db, public domain) → 0.jpg, 1.jpg
// Folders no longer referenced are removed. Run after changing media ids: `bun scripts/exercise-images.ts`.
// Needs macOS `sips` for resizing.
import { $ } from 'bun'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs'

const FEDB = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises'
const EK = 'https://raw.githubusercontent.com/everkinetic/data/main/dist/png'
const root = new URL('../public/exercises/', import.meta.url).pathname
const seed = readFileSync(new URL('../src/server/exercise-seed.ts', import.meta.url), 'utf8')
const ids = [...new Set([...seed.matchAll(/media: '([^']+)'/g)].map((m) => m[1]!))]

for (const id of ids) {
  const dir = `${root}${id}/`
  mkdirSync(dir, { recursive: true })
  const ek = id.startsWith('ek-')
  for (const frame of [0, 1]) {
    const file = `${dir}${frame}.${ek ? 'png' : 'jpg'}`
    if (existsSync(file)) continue
    const url = ek ? `${EK}/${id.slice(3)}-${frame ? 'tension' : 'relaxation'}.png` : `${FEDB}/${id}/${frame}.jpg`
    const res = await fetch(url)
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
    await Bun.write(file, res)
    await (ek ? $`sips -Z 600 ${file} --out ${file}` : $`sips -Z 600 -s format jpeg -s formatOptions 70 ${file} --out ${file}`).quiet()
  }
  console.log('ok', id)
}

for (const dir of readdirSync(root)) if (!ids.includes(dir)) rmSync(`${root}${dir}`, { recursive: true })
