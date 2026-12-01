/*
  The text of a PDF, read on the phone with pdf.js (Mozilla's PDF reader): only the text goes to the
  server, the file never leaves the device. Loaded on demand (it is big) and served by the app itself,
  worker included, as the Content Security Policy wants. A scanned PDF (pages that are pictures) has no
  text: its first pages come back drawn as images instead, for the coach to read like photos.
*/
import { IMPORT_IMAGES_MAX } from '@/shared/training'
import { canvasToJpeg, MAX_SIDE } from './images'

// Either the text, or (a scan) the first pages as JPEG data: URLs.
export type PdfRead = { text: string; pages: number; images: string[] }

// Text items sharing a baseline form a line; lines top to bottom, items left to right (tables stay rows).
type Item = { str: string; x: number; y: number }

function linesOf(items: Item[]) {
  const rows: { y: number; items: Item[] }[] = []
  for (const it of items) {
    if (!it.str.trim()) continue
    const row = rows.find((r) => Math.abs(r.y - it.y) < 3)
    if (row) row.items.push(it)
    else rows.push({ y: it.y, items: [it] })
  }
  return rows
    .sort((a, b) => b.y - a.y)
    .map((r) =>
      r.items
        .sort((a, b) => a.x - b.x)
        .map((i) => i.str.trim())
        .join(' ')
        .replace(/\s+/g, ' '),
    )
}

export async function readPdf(file: File): Promise<PdfRead> {
  const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')])
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) })
  try {
    const doc = await task.promise
    const pages: string[] = []
    for (let n = 1; n <= doc.numPages; n++) {
      const content = await (await doc.getPage(n)).getTextContent()
      const items = content.items.flatMap((i) => ('str' in i ? [{ str: i.str, x: i.transform[4] as number, y: i.transform[5] as number }] : []))
      pages.push(linesOf(items).join('\n'))
    }
    const text = pages.join('\n\n').trim()
    if (text) return { text, pages: doc.numPages, images: [] }
    // A scan: draw the pages, the longest side at most MAX_SIDE pixels.
    const images: string[] = []
    for (let n = 1; n <= Math.min(doc.numPages, IMPORT_IMAGES_MAX); n++) {
      const page = await doc.getPage(n)
      const base = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: MAX_SIDE / Math.max(base.width, base.height) })
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(viewport.width)
      canvas.height = Math.round(viewport.height)
      await page.render({ canvas, viewport }).promise
      images.push(canvasToJpeg(canvas))
    }
    return { text: '', pages: doc.numPages, images }
  } finally {
    await task.destroy()
  }
}
