import { afterEach, describe, expect, spyOn, test } from 'bun:test'
import { app } from '@/server/app'
import { parseLabelResponse, readLabel } from '@/server/label-reader'

const completion = (content: string) =>
  new Response(JSON.stringify({ choices: [{ message: { content } }] }), { headers: { 'content-type': 'application/json' } })

const image = () => new File([new Uint8Array([0xff, 0xd8, 0xff])], 'label.jpg', { type: 'image/jpeg' })

describe('parseLabelResponse', () => {
  test('extracts JSON from fenced or thinking output and normalises numbers', () => {
    const out = parseLabelResponse(
      '<think>hmm</think>```json\n{"found": true, "basis": "100g", "kcal": 70, "protein": "8,7", "carbs": 8.7, "fat": 0, "sugar": 7.2, "fiber": null, "salt": "0.08 g"}\n```',
    )
    expect(out).toEqual({ found: true, basis: '100g', kcal: 70, protein: 8.7, carbs: 8.7, fat: 0, sugar: 7.2, fiber: null, salt: 0.08 })
  })

  test('no label found: missing keys become null', () => {
    expect(parseLabelResponse('{"found": false}')).toMatchObject({ found: false, basis: null, kcal: null, salt: null })
  })

  test('rejects garbage', () => {
    expect(() => parseLabelResponse('sorry, I cannot read that')).toThrow()
  })
})

describe('readLabel', () => {
  test('sends the image as a data URL with thinking disabled', async () => {
    process.env.REGOLO_API_KEY = 'test-key'
    let sent: any
    const fakeFetch = (async (_url: string, init: RequestInit) => {
      sent = JSON.parse(init.body as string)
      return completion('{"found": true, "basis": "100ml", "kcal": 42}')
    }) as unknown as typeof fetch
    const out = await readLabel(image(), fakeFetch)
    expect(out).toMatchObject({ found: true, basis: '100ml', kcal: 42 })
    expect(sent.chat_template_kwargs).toEqual({ enable_thinking: false })
    expect(sent.messages[0].content[1].image_url.url).toStartWith('data:image/jpeg;base64,')
  })
})

describe('POST /api/products/read-label', () => {
  const post = () => {
    const form = new FormData()
    form.append('image', image())
    return app.request('/api/products/read-label', { method: 'POST', body: form })
  }

  afterEach(() => {
    delete process.env.REGOLO_API_KEY
  })

  test('503 when Regolo is not configured', async () => {
    delete process.env.REGOLO_API_KEY
    expect((await post()).status).toBe(503)
  })

  test('returns the reading', async () => {
    process.env.REGOLO_API_KEY = 'test-key'
    const spy = spyOn(globalThis, 'fetch').mockResolvedValue(completion('{"found": true, "basis": "100g", "kcal": 544, "fat": 32}'))
    const res = await post()
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ found: true, kcal: 544, fat: 32 })
    spy.mockRestore()
  })

  test('502 when Regolo fails', async () => {
    process.env.REGOLO_API_KEY = 'test-key'
    const spy = spyOn(globalThis, 'fetch').mockResolvedValue(new Response('boom', { status: 500 }))
    expect((await post()).status).toBe(502)
    spy.mockRestore()
  })
})
