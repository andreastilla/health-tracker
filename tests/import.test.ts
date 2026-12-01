import { afterEach, describe, expect, spyOn, test } from 'bun:test'
import { and, eq } from 'drizzle-orm'
import { app } from '@/server/app'
import { db } from '@/server/db/client'
import { aiCalls, aiProposals, coachMessages, exercises, trainingPrograms } from '@/server/db/schema'
import { generateImport, importMessages, prescription, type ImportDraft } from '@/server/coach/import'

process.env.REGOLO_API_KEY = 'test'

const req = (method: string, path: string, body?: unknown) =>
  app.request(`/api${path}`, { method, headers: body ? { 'content-type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined })
const json = async <T>(r: Response | Promise<Response>) => (await (await r).json()) as T
const reply = (obj: unknown) => new Response(JSON.stringify({ choices: [{ message: { content: `\`\`\`json\n${JSON.stringify(obj)}\n\`\`\`` } }] }))
const exId = (name: string) => db.select().from(exercises).where(eq(exercises.name, name)).get()!.id

const TEXT = `SCHEDA A
Spinte manubri panca 30° 3x6-8 rec 90" (con set di avvicinamento)
French press manubri 3x12-10-8 rec 90"
Overhead extension fascia 3x10 rec 60"
SCHEDA B
Overhead extension fascia 3x12 rec 60"`

// What a good copy of TEXT looks like: one matched exercise, one pyramid, one new exercise used twice.
const copy = () => ({
  explanation: 'Ho trovato 2 giorni. La French press è una piramide 12-10-8: controlla.',
  program: {
    name: 'Scheda del PT',
    goal: null,
    weeks: 8,
    notes: 'Riscaldamento: mobilità',
    days: [
      {
        name: 'A',
        weekday: null,
        exercises: [
          {
            source: 'Spinte manubri panca 30° 3x6-8',
            exerciseId: exId('Panca inclinata con manubri'),
            sets: 3,
            repsMin: 6,
            repsMax: 8,
            restSec: 90,
            notes: 'Con set di avvicinamento',
            doubt: null,
          },
          {
            source: 'French press manubri 3x12-10-8',
            exerciseId: exId('French press'),
            sets: 3,
            repsMin: 8,
            repsMax: 12,
            restSec: 90,
            notes: '12-10-8',
            doubt: 'Piramide 12-10-8: per ora 8–12.',
          },
          {
            source: 'Overhead extension fascia 3x10',
            exerciseId: null,
            newExercise: {
              name: 'Overhead extension con elastico',
              kind: 'corpo_libero',
              pattern: 'tricipiti',
              muscles: ['tricipiti'],
              equipment: ['elastici'],
            },
            sets: 3,
            repsMin: 10,
            repsMax: 10,
            restSec: 60,
          },
        ],
      },
      {
        name: 'B',
        weekday: null,
        exercises: [
          {
            source: 'Overhead extension fascia 3x12',
            exerciseId: null,
            newExercise: { name: 'overhead extension con elastico', kind: 'corpo_libero', muscles: ['tricipiti'] },
            sets: 3,
            repsMin: 12,
            repsMax: 12,
            restSec: 60,
          },
        ],
      },
    ],
  },
})

afterEach(() => {
  for (const t of [coachMessages, aiProposals, trainingPrograms, aiCalls]) db.delete(t).run()
  db.delete(exercises).where(eq(exercises.name, 'Overhead extension con elastico')).run()
})

// The background generation is done when the proposal leaves "in_corso".
async function settled(id: number) {
  for (let i = 0; i < 50; i++) {
    const p = db.select().from(aiProposals).where(eq(aiProposals.id, id)).get()!
    if (p.status !== 'in_corso') return p
    await Bun.sleep(10)
  }
  throw new Error('still running')
}

describe('importing the trainer’s program', () => {
  test('the prompt carries the PDF text, the catalog and the person’s note', () => {
    const [system, user] = importMessages(TEXT, 'Mi alleno lunedì e giovedì')
    expect(system!.content).toContain('TRANSCRIBE')
    expect(user!.content).toContain('French press manubri 3x12-10-8')
    expect(user!.content).toContain('"Mi alleno lunedì e giovedì"')
    expect(user!.content).toContain('Panca inclinata con manubri')
  })

  test('a copy: catalog matches, one new exercise for both days, every row in every version', async () => {
    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(async () => reply(copy()))
    const r = await generateImport(importMessages(TEXT, null))
    fetchSpy.mockRestore()
    expect(r.attempts).toBe(1)
    expect(r.draft.newExercises).toHaveLength(1)
    const [a, b] = r.draft.days
    expect(a!.exercises.map((e) => e.exerciseId)).toEqual([exId('Panca inclinata con manubri'), exId('French press'), -1])
    expect(b!.exercises[0]!.exerciseId).toBe(-1)
    expect(a!.exercises.every((e) => e.minLevel === 1 && e.maxLevel === 3)).toBe(true)
    expect(a!.exercises[1]).toMatchObject({ repsMin: 8, repsMax: 12, notes: '12-10-8', doubt: 'Piramide 12-10-8: per ora 8–12.' })
  })

  test('the app derives pyramids, per-side reps and held seconds itself', () => {
    // The scheme gives the range and stays in the notes (it would be lost once approved).
    expect(prescription({ repsMin: 6, repsMax: 6, notes: 'ultima al limite' }, { scheme: '8-6-6-4' })).toEqual({
      repsMin: 4,
      repsMax: 8,
      notes: '8-6-6-4 · ultima al limite',
    })
    expect(prescription({ notes: 'piramide 12-10-8' }, { scheme: '12-10-8' }).notes).toBe('piramide 12-10-8')
    // "10/10": doubled only where the app counts both sides; elsewhere one side's reps, said in the notes.
    expect(prescription({ repsMin: 10, repsMax: 10 }, { perSide: true, sided: true })).toMatchObject({ repsMin: 20, repsMax: 20 })
    expect(prescription({ repsMin: 10, repsMax: 10 }, { perSide: true })).toEqual({ repsMin: 10, repsMax: 10, notes: 'per lato' })
    // A held position left without seconds: the hold from the line, not the rest after it.
    expect(prescription({}, { timed: true, source: 'Plank 3x40" rec 30"' })).toMatchObject({ repsMin: 40, repsMax: 40 })
    expect(prescription({ repsMin: 60, repsMax: 60 }, { timed: true, source: 'Plank 3x40"' })).toMatchObject({ repsMin: 60 })
    expect(prescription({}, { timed: false, source: 'Squat 3x10 rec 90"' })).toMatchObject({ repsMin: null })
  })

  test('an unknown id goes back to the model to fix', async () => {
    const bad = copy()
    bad.program.days[0]!.exercises[0]!.exerciseId = 999999
    let calls = 0
    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(async () => reply(calls++ === 0 ? bad : copy()))
    const r = await generateImport(importMessages(TEXT, null))
    const retry = JSON.parse((fetchSpy.mock.calls[1]![1] as RequestInit).body as string) as { messages: { content: string }[] }
    fetchSpy.mockRestore()
    expect(r.attempts).toBe(2)
    expect(retry.messages.at(-1)!.content).toContain('999999')
  })

  test('from the text to the active program, with a correction in between', async () => {
    expect((await req('POST', '/coach/import', { text: 'troppo corto' })).status).toBe(400)

    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(async () => reply(copy()))
    const started = await req('POST', '/coach/import', { text: TEXT, note: 'Lunedì e giovedì' })
    expect(started.status).toBe(202)
    const first = await settled(((await started.json()) as { id: number }).id)
    expect(first).toMatchObject({ status: 'bozza', origin: 'importazione', kind: 'scheda' })
    // In the chat like any other draft: what was asked, then the card that follows the draft.
    const chat = () => db.select().from(coachMessages).where(eq(coachMessages.userId, 1)).all()
    expect(chat().map((m) => [m.role, m.kind, m.proposalId])).toEqual([
      ['user', 'action', null],
      ['assistant', 'proposal', first.id],
    ])
    expect(chat()[0]!.content).toBe('Importa la scheda del PT: Lunedì e giovedì')

    // "No, it's not right": a new draft from the same conversation plus the correction.
    const fixed = copy()
    fixed.program.days[0]!.weekday = 1
    fetchSpy.mockImplementation(async () => reply(fixed))
    const corrected = await json<{ id: number }>(req('POST', `/coach/proposals/${first.id}/correct`, { message: 'Il giorno A è il lunedì' }))
    const second = await settled(corrected.id)
    const lastCall = JSON.parse((fetchSpy.mock.calls.at(-1)![1] as RequestInit).body as string) as { messages: { role: string; content: string }[] }
    fetchSpy.mockRestore()
    expect(lastCall.messages.at(-1)!.content).toContain('Il giorno A è il lunedì')
    expect(lastCall.messages.some((m) => m.content.includes('French press manubri 3x12-10-8'))).toBe(true)
    expect(db.select().from(aiProposals).where(eq(aiProposals.id, first.id)).get()!.status).toBe('scartata')
    expect((second.draft as ImportDraft).days[0]!.weekday).toBe(1)
    // The correction is a new turn of the chat, with a card for the new draft.
    expect(
      chat()
        .slice(2)
        .map((m) => [m.role, m.kind, m.proposalId, m.role === 'user' ? m.content : null]),
    ).toEqual([
      ['user', 'action', null, 'Correggi la scheda: Il giorno A è il lunedì'],
      ['assistant', 'proposal', second.id, null],
    ])

    // "Yes, create it": the new exercise joins the catalog once, the program is active and marked as the trainer's.
    const approved = await json<{ appliedId: number }>(req('POST', `/coach/proposals/${second.id}/approve`))
    const program = db.select().from(trainingPrograms).where(eq(trainingPrograms.id, approved.appliedId)).get()!
    expect(program).toMatchObject({ name: 'Scheda del PT', source: 'pt', isActive: true, notes: 'Riscaldamento: mobilità' })
    const made = db
      .select()
      .from(exercises)
      .where(and(eq(exercises.userId, 1), eq(exercises.name, 'Overhead extension con elastico')))
      .all()
    expect(made).toHaveLength(1)
    expect(made[0]).toMatchObject({ kind: 'corpo_libero', muscles: ['tricipiti'], equipment: ['elastici'] })
    type Program = { days: { name: string; weekday: number | null; exercises: { exerciseId: number; notes: string | null }[] }[] }
    const saved = await json<Program>(req('GET', `/training/programs/${approved.appliedId}`))
    expect(saved.days.map((d) => [d.name, d.weekday])).toEqual([
      ['A', 1],
      ['B', null],
    ])
    expect(saved.days[1]!.exercises[0]!.exerciseId).toBe(made[0]!.id)
  })

  test('photos are read into text by the coach, at most four, counted as a short call', async () => {
    const photo = 'data:image/jpeg;base64,/9j/AAAA'
    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(JSON.stringify({ choices: [{ message: { content: TEXT } }] })))
    const r = await req('POST', '/coach/import/read', { images: [photo, photo] })
    const sent = JSON.parse((fetchSpy.mock.calls[0]![1] as RequestInit).body as string) as { messages: { content: unknown }[] }
    fetchSpy.mockRestore()
    expect(r.status).toBe(200)
    expect(((await r.json()) as { text: string }).text).toBe(TEXT)
    // Both images reach the model, after the request.
    expect(sent.messages[1]!.content).toEqual([
      { type: 'text', text: 'Write out this training program.' },
      { type: 'image_url', image_url: { url: photo } },
      { type: 'image_url', image_url: { url: photo } },
    ])
    expect(db.select().from(aiCalls).where(eq(aiCalls.kind, 'lettura_scheda')).all()).toHaveLength(1)

    expect((await req('POST', '/coach/import/read', { images: Array(5).fill(photo) })).status).toBe(400)
    expect((await req('POST', '/coach/import/read', { images: ['data:text/html;base64,AAAA'] })).status).toBe(400)
  })

  test('photos with no program in them: the page is told so', async () => {
    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(JSON.stringify({ choices: [{ message: { content: 'NONE' } }] })))
    const r = await req('POST', '/coach/import/read', { images: ['data:image/png;base64,AAAA'] })
    fetchSpy.mockRestore()
    expect(r.status).toBe(502)
    expect(((await r.json()) as { error: string }).error).toContain('scheda di allenamento leggibile')
  })

  test('only imported drafts can be corrected', async () => {
    const p = db.insert(aiProposals).values({ userId: 1, kind: 'scheda', origin: 'generazione', status: 'bozza', model: 'm' }).returning().get()
    expect((await req('POST', `/coach/proposals/${p.id}/correct`, { message: 'x' })).status).toBe(404)
  })
})
