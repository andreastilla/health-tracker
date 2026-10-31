import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { app } from '@/server/app'
import { db } from '@/server/db/client'
import { aiProposals, bodyWeights, coachMessages, diaryEntries, plans, userProfile } from '@/server/db/schema'
import { splitAction } from '@/server/coach/chat'
import { reviewFacts } from '@/server/coach/review'
import { profileSnapshot } from '@/server/profile'
import { addDays } from '@/shared/nutrition'

process.env.REGOLO_API_KEY = 'test'
const TODAY = '2026-11-01'

// Two weeks before `today`: weight moving by `perWeek` kg, and `kcal` eaten every day (null = nothing logged).
function seed(kcal: number | null, startKg: number, perWeek: number, today = TODAY) {
  for (let i = 1; i <= 14; i++) {
    const date = addDays(today, -i)
    if (kcal !== null) db.insert(diaryEntries).values({ date, mealSlot: 'pranzo', kind: 'quick', label: 'x', kcal, protein: 170 }).run()
    db.insert(bodyWeights).values({ date, weightKg: startKg + (perWeek * (14 - i)) / 7 }).run()
  }
}
const eat = (kcal: number, today = TODAY) => {
  for (let i = 1; i <= 14; i++) db.insert(diaryEntries).values({ date: addDays(today, -i), mealSlot: 'pranzo', kind: 'quick', label: 'x', kcal, protein: 170 }).run()
}

beforeEach(() => {
  db.insert(userProfile)
    .values({ birthDate: '1990-01-01', sex: 'm', heightCm: 180, activityLevel: 'moderato', goal: 'dimagrire', rateKgPerWeek: 0.5 })
    .run()
})

afterEach(() => {
  for (const t of [coachMessages, aiProposals, diaryEntries, bodyWeights, userProfile, plans]) db.delete(t).run()
})

describe('weekly review facts', () => {
  test('on target but not losing: lowers the target, capped per review', () => {
    seed(null, 85, 0)
    const target = profileSnapshot(TODAY).targets!.kcalTarget
    eat(target)

    const f = reviewFacts(TODAY)
    expect(f.weeklyChangeKg).toBe(0)
    expect(f.expectedWeeklyChangeKg).toBe(-0.5)
    // 0.5 kg/week gap ≈ 550 kcal/day, capped at 200.
    expect(f.suggestedKcalTarget).toBe(target - 200)
    expect(f.observedTdee).toBe(target)
  })

  test('poor adherence: no target change, says why', () => {
    seed(3500, 85, 0.3)
    const f = reviewFacts(TODAY)
    expect(f.suggestedKcalTarget).toBeNull()
    expect(f.notes.join()).toContain('Aderenza')
  })

  test('review drafts carry the adapted target and the facts', async () => {
    // The route uses the real clock.
    const today = new Date().toISOString().slice(0, 10)
    seed(null, 85, 0, today)
    const target = profileSnapshot().targets!.kcalTarget
    eat(target, today)

    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(async () => new Response('{}', { status: 500 }))
    const res = await app.request('/api/coach/review', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kinds: ['piano_alimentare'] }),
    })
    expect(res.status).toBe(202)
    const [p] = (await res.json()) as { sent: { content: string }[] }[]
    fetchSpy.mockRestore()
    const prompt = p!.sent[1]!.content
    expect(prompt).toContain('REVIEW_FACTS')
    expect(prompt).toContain(`"kcalTarget":${target - 200}`)
  })
})

describe('chat', () => {
  test('splitAction', () => {
    expect(splitAction('Ciao.\nAZIONE: {"kind": "scheda", "request": "niente squat"}')).toEqual({
      text: 'Ciao.',
      action: { kind: 'scheda', request: 'niente squat' },
    })
    expect(splitAction('Solo un **consiglio**.')).toEqual({ text: 'Solo un consiglio.', action: null })
    expect(splitAction('x\nAZIONE: {broken')).toMatchObject({ action: null })
  })

  test('a reply with an action starts a draft linked to the message', async () => {
    seed(2000, 85, -0.5)
    let calls = 0
    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(async () => {
      calls++
      const content = calls === 1 ? 'Togliamo le spinte sopra la testa.\nAZIONE: {"kind":"scheda","request":"togliere lento avanti"}' : 'not json'
      return new Response(JSON.stringify({ choices: [{ message: { content } }] }))
    })
    const res = await app.request('/api/coach/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message: 'mi fa male la spalla' }),
    })
    const msg = (await res.json()) as { content: string; proposalId: number | null }
    expect(msg.content).toBe('Togliamo le spinte sopra la testa.')
    expect(msg.proposalId).not.toBeNull()
    await Bun.sleep(20)
    fetchSpy.mockRestore()
    const all = (await (await app.request('/api/coach/chat')).json()) as { role: string }[]
    expect(all.map((m) => m.role)).toEqual(['user', 'assistant'])
  })
})
