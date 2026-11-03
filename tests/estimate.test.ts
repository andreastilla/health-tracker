import { afterEach, describe, expect, spyOn, test } from 'bun:test'
import { app } from '@/server/app'
import { db } from '@/server/db/client'
import { aiCalls, diaryDays, diaryEntries } from '@/server/db/schema'

process.env.REGOLO_API_KEY = 'test'

const post = (path: string, body: unknown, method = 'POST') =>
  app.request(`/api${path}`, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })

const reply = (content: string) => new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 })

afterEach(() => {
  for (const t of [aiCalls, diaryEntries, diaryDays]) db.delete(t).run()
})

describe('meal estimate ("Descrivi")', () => {
  test('returns the dishes rounded, counts the call', async () => {
    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(async () =>
      reply(
        'Ecco: {"items": [{"label": "Spaghetti alle vongole", "portion": "1 piatto, ~350 g", "kcal": 612.4, "protein": 24.44, "carbs": 80, "fat": 20}, {"label": "Calice di bianco", "portion": "150 ml", "kcal": 120, "protein": 0, "carbs": 4, "fat": 0}], "note": "Olio difficile da stimare"}',
      ),
    )
    const res = await post('/coach/estimate', { text: 'spaghetti alle vongole e un calice di bianco' })
    fetchSpy.mockRestore()
    expect(res.status).toBe(200)
    const body = (await res.json()) as { items: { label: string; kcal: number; protein: number }[]; note: string }
    expect(body.items).toHaveLength(2)
    expect(body.items[0]).toMatchObject({ label: 'Spaghetti alle vongole', kcal: 612, protein: 24.4 })
    expect(body.note).toBe('Olio difficile da stimare')
    expect(db.select().from(aiCalls).all()).toHaveLength(1)
  })

  test('shares the daily cap with the chat', async () => {
    for (let i = 0; i < 50; i++) db.insert(aiCalls).values({ kind: 'stima_pasto' }).run()
    const fetchSpy = spyOn(globalThis, 'fetch')
    const res = await post('/coach/estimate', { text: 'frittura mista' })
    expect(res.status).toBe(429)
    expect(fetchSpy).not.toHaveBeenCalled()
    fetchSpy.mockRestore()
  })

  test('a bad model reply is an error, not a guess', async () => {
    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(async () => reply('{"items": [{"label": "x", "kcal": "tanto"}]}'))
    const res = await post('/coach/estimate', { text: 'frittura mista' })
    fetchSpy.mockRestore()
    expect(res.status).toBe(502)
  })

  test('estimated entries keep the flag when edited', async () => {
    const res = await post('/diary/day/2026-11-01/entries', {
      mealSlot: 'cena',
      items: [{ kind: 'quick', label: 'Frittura mista', kcal: 700, protein: 30, carbs: 50, fat: 40, estimated: true }],
    })
    const [entry] = (await res.json()) as { id: number; estimated: boolean }[]
    expect(entry!.estimated).toBe(true)
    const edited = (await (await post(`/diary/entries/${entry!.id}`, { label: 'Frittura mista', kcal: 800 }, 'PUT')).json()) as {
      estimated: boolean
      kcal: number
    }
    expect(edited).toMatchObject({ estimated: true, kcal: 800 })
  })
})
