/*
  Photos made small enough to send: the longest side at most MAX_SIDE pixels, JPEG. A phone photo is
  4000+ px and several MB; text stays readable at this size (checked with a trainer's program).
*/

export const MAX_SIDE = 1600

export const canvasToJpeg = (canvas: HTMLCanvasElement) => canvas.toDataURL('image/jpeg', 0.82)

export async function shrinkImage(file: File): Promise<string> {
  // imageOrientation: a phone photo shot sideways comes out the right way up.
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')!
  // White under transparent screenshots (JPEG has no transparency: it would turn black).
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvasToJpeg(canvas)
}
