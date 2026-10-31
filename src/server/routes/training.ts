import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { and, asc, desc, eq, gte, inArray, like, lte, sql } from 'drizzle-orm'
import { db } from '../db/client'
import { EXERCISE_KINDS, exercises, programDays, trainingPrograms, workoutSessions, workoutSets } from '../db/schema'
import { touchDay } from '../diary'
import { currentWeight } from '../profile'
import {
  USER_ID,
  activeProgramId,
  createProgram,
  lastPerformance,
  loadProgram,
  missingExercises,
  programInput,
  suggestedDay,
  writeDays,
} from '../training'
import { addDays } from '../../shared/nutrition'
import { nextWeekKmCap, oneRepMax, progression, sessionKcal, type ExerciseKind } from '../../shared/training'

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const idParam = z.object({ id: z.coerce.number().int().positive() })
const optNum = z.number().min(0).nullish()

const exerciseInput = z.object({
  name: z.string().trim().min(1),
  kind: z.enum(EXERCISE_KINDS),
  compound: z.boolean().default(false),
  muscles: z.array(z.string().trim().min(1)).default([]),
  equipment: z.array(z.string().trim().min(1)).default([]),
  notes: z.string().trim().max(1000).nullish(),
})

const setInput = z.object({
  exerciseId: z.number().int().positive(),
  reps: z.number().int().min(0).max(500).nullish(),
  loadKg: optNum,
  durationMin: optNum,
  distanceKm: optNum,
  avgHr: z.number().int().min(30).max(240).nullish(),
})

const mineProgram = (id: number) => and(eq(trainingPrograms.userId, USER_ID), eq(trainingPrograms.id, id))
const mineSession = (id: number) => and(eq(workoutSessions.userId, USER_ID), eq(workoutSessions.id, id))

function activate(id: number) {
  db.transaction((tx) => {
    tx.update(trainingPrograms).set({ isActive: false }).where(eq(trainingPrograms.userId, USER_ID)).run()
    tx.update(trainingPrograms).set({ isActive: true }).where(mineProgram(id)).run()
  })
}

const kmBetween = (from: string, to: string) =>
  db
    .select({ km: sql<number | null>`sum(${workoutSets.distanceKm})` })
    .from(workoutSets)
    .innerJoin(workoutSessions, eq(workoutSessions.id, workoutSets.sessionId))
    .where(and(eq(workoutSets.userId, USER_ID), gte(workoutSessions.date, from), lte(workoutSessions.date, to)))
    .get()?.km ?? 0

// Everything the session screen needs: targets from the program day, what was done, last time, next step.
function sessionView(id: number) {
  const session = db.select().from(workoutSessions).where(mineSession(id)).get()
  if (!session) return null
  const sets = db.select().from(workoutSets).where(eq(workoutSets.sessionId, id)).orderBy(asc(workoutSets.id)).all()

  const day = session.programDayId
    ? db.select().from(programDays).where(eq(programDays.id, session.programDayId)).get()
    : undefined
  const planned = day ? (loadProgram(day.programId)?.days.find((d) => d.id === day.id)?.exercises ?? []) : []

  // Planned exercises first, then anything logged off-plan.
  const ids = [...new Set([...planned.map((p) => p.exerciseId), ...sets.map((s) => s.exerciseId)])]
  const catalog = ids.length ? db.select().from(exercises).where(inArray(exercises.id, ids)).all() : []
  const weekKm = kmBetween(addDays(session.date, -7), addDays(session.date, -1))

  const items = ids.map((exerciseId) => {
    const exercise = catalog.find((e) => e.id === exerciseId)!
    const target = planned.find((p) => p.exerciseId === exerciseId) ?? null
    const last = lastPerformance(exerciseId, id)
    const suggestion =
      exercise.kind === 'cardio'
        ? null
        : progression(
            exercise.kind,
            exercise.compound,
            {
              sets: target?.sets ?? null,
              repsMin: target?.repsMin ?? null,
              repsMax: target?.repsMax ?? null,
              targetLoadKg: target?.targetLoadKg ?? null,
            },
            last?.sets ?? [],
          )
    return { exercise, target, last, suggestion, sets: sets.filter((s) => s.exerciseId === exerciseId) }
  })

  return { session, items, cardio: { lastWeekKm: Math.round(weekKm * 10) / 10, weekCapKm: nextWeekKmCap(weekKm) } }
}

export const trainingRoutes = new Hono()
  // --- exercise catalog
  .get('/exercises', zValidator('query', z.object({ q: z.string().optional(), kind: z.enum(EXERCISE_KINDS).optional() })), (c) => {
    const { q, kind } = c.req.valid('query')
    return c.json(
      db
        .select()
        .from(exercises)
        .where(
          and(eq(exercises.userId, USER_ID), q?.trim() ? like(exercises.name, `%${q.trim()}%`) : undefined, kind ? eq(exercises.kind, kind) : undefined),
        )
        .orderBy(asc(exercises.name))
        .all(),
    )
  })
  .post('/exercises', zValidator('json', exerciseInput), (c) => {
    const input = c.req.valid('json')
    const clash = db
      .select({ id: exercises.id })
      .from(exercises)
      .where(and(eq(exercises.userId, USER_ID), eq(exercises.name, input.name)))
      .get()
    if (clash) return c.json({ error: 'exercise_exists' }, 409)
    return c.json(db.insert(exercises).values({ ...input, userId: USER_ID }).returning().get(), 201)
  })

  // --- programs
  .get('/programs', (c) =>
    c.json(
      db
        .select()
        .from(trainingPrograms)
        .where(eq(trainingPrograms.userId, USER_ID))
        .orderBy(desc(trainingPrograms.isActive), desc(trainingPrograms.updatedAt))
        .all(),
    ),
  )
  .get('/programs/:id', zValidator('param', idParam), (c) => {
    const full = loadProgram(c.req.valid('param').id)
    return full ? c.json(full, 200) : c.json({ error: 'not_found' }, 404)
  })
  .post('/programs', zValidator('json', programInput), (c) => {
    const input = c.req.valid('json')
    if (missingExercises(input.days.flatMap((d) => d.exercises.map((e) => e.exerciseId)))) return c.json({ error: 'exercise_not_found' }, 400)
    return c.json(createProgram(input), 201)
  })
  .put('/programs/:id', zValidator('param', idParam), zValidator('json', programInput), (c) => {
    const { id } = c.req.valid('param')
    const { days, ...rest } = c.req.valid('json')
    if (!db.select({ id: trainingPrograms.id }).from(trainingPrograms).where(mineProgram(id)).get()) return c.json({ error: 'not_found' }, 404)
    if (missingExercises(days.flatMap((d) => d.exercises.map((e) => e.exerciseId)))) return c.json({ error: 'exercise_not_found' }, 400)
    db.transaction((tx) => {
      tx.update(trainingPrograms)
        .set({ ...rest, updatedAt: sql`(unixepoch())` })
        .where(mineProgram(id))
        .run()
      writeDays(tx, id, days)
    })
    return c.json(loadProgram(id), 200)
  })
  .post('/programs/:id/activate', zValidator('param', idParam), (c) => {
    const { id } = c.req.valid('param')
    if (!db.select({ id: trainingPrograms.id }).from(trainingPrograms).where(mineProgram(id)).get()) return c.json({ error: 'not_found' }, 404)
    activate(id)
    return c.json({ ok: true }, 200)
  })
  .delete('/programs/:id', zValidator('param', idParam), (c) => {
    const row = db.delete(trainingPrograms).where(mineProgram(c.req.valid('param').id)).returning().get()
    return row ? c.json({ ok: true }, 200) : c.json({ error: 'not_found' }, 404)
  })

  // --- today: active program, suggested day, sessions already logged
  .get('/today/:date', zValidator('param', z.object({ date: isoDate })), (c) => {
    const { date } = c.req.valid('param')
    const programId = activeProgramId()
    const program = programId ? loadProgram(programId) : null
    const sessions = db
      .select()
      .from(workoutSessions)
      .where(and(eq(workoutSessions.userId, USER_ID), eq(workoutSessions.date, date)))
      .orderBy(asc(workoutSessions.id))
      .all()
    const recent = db
      .select()
      .from(workoutSessions)
      .where(and(eq(workoutSessions.userId, USER_ID), lte(workoutSessions.date, date)))
      .orderBy(desc(workoutSessions.date), desc(workoutSessions.id))
      .limit(10)
      .all()
    return c.json({ program, suggestedDayId: program ? (suggestedDay(program, date)?.id ?? null) : null, sessions, recent })
  })

  // --- sessions: created at the start, sets logged one by one, finished at the end
  .post('/sessions', zValidator('json', z.object({ date: isoDate, programDayId: z.number().int().positive().nullish() })), (c) => {
    const { date, programDayId } = c.req.valid('json')
    const day = programDayId
      ? db.select().from(programDays).where(and(eq(programDays.userId, USER_ID), eq(programDays.id, programDayId))).get()
      : undefined
    if (programDayId && !day) return c.json({ error: 'not_found' }, 404)
    const row = db.transaction((tx) => {
      const session = tx
        .insert(workoutSessions)
        .values({ userId: USER_ID, date, programDayId: day?.id ?? null, label: day?.name ?? 'Sessione libera' })
        .returning()
        .get()
      // A logged session makes it a training day in the diary.
      touchDay(tx, date, 'allenamento')
      return session
    })
    return c.json(row, 201)
  })
  .get('/sessions/:id', zValidator('param', idParam), (c) => {
    const view = sessionView(c.req.valid('param').id)
    return view ? c.json(view, 200) : c.json({ error: 'not_found' }, 404)
  })
  .post('/sessions/:id/sets', zValidator('param', idParam), zValidator('json', setInput), (c) => {
    const { id } = c.req.valid('param')
    const input = c.req.valid('json')
    if (!db.select({ id: workoutSessions.id }).from(workoutSessions).where(mineSession(id)).get()) return c.json({ error: 'not_found' }, 404)
    if (missingExercises([input.exerciseId])) return c.json({ error: 'exercise_not_found' }, 400)
    return c.json(db.insert(workoutSets).values({ ...input, userId: USER_ID, sessionId: id }).returning().get(), 201)
  })
  .delete('/sets/:id', zValidator('param', idParam), (c) => {
    const row = db
      .delete(workoutSets)
      .where(and(eq(workoutSets.userId, USER_ID), eq(workoutSets.id, c.req.valid('param').id)))
      .returning()
      .get()
    return row ? c.json({ ok: true }, 200) : c.json({ error: 'not_found' }, 404)
  })
  // Finish: duration, effort, notes; estimates kcal and refreshes the day's target.
  .post(
    '/sessions/:id/finish',
    zValidator('param', idParam),
    zValidator(
      'json',
      z.object({
        durationMin: z.number().min(1).max(600),
        rpe: z.number().min(1).max(10).nullish(),
        notes: z.string().trim().max(2000).nullish(),
      }),
    ),
    (c) => {
      const { id } = c.req.valid('param')
      const input = c.req.valid('json')
      const session = db.select().from(workoutSessions).where(mineSession(id)).get()
      if (!session) return c.json({ error: 'not_found' }, 404)

      const sets = db
        .select({ kind: exercises.kind, distanceKm: workoutSets.distanceKm })
        .from(workoutSets)
        .innerJoin(exercises, eq(exercises.id, workoutSets.exerciseId))
        .where(eq(workoutSets.sessionId, id))
        .all()
      const count = new Map<ExerciseKind, number>()
      for (const s of sets) count.set(s.kind, (count.get(s.kind) ?? 0) + 1)
      const kind = [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'pesi'
      const km = sets.reduce((sum, s) => sum + (s.distanceKm ?? 0), 0)
      const weight = currentWeight()
      const kcalEst = weight ? sessionKcal(kind, input.durationMin, weight.weightKg, km || null) : null

      const row = db.transaction((tx) => {
        const updated = tx
          .update(workoutSessions)
          .set({ ...input, kcalEst, finishedAt: new Date(), updatedAt: sql`(unixepoch())` })
          .where(eq(workoutSessions.id, id))
          .returning()
          .get()
        touchDay(tx, session.date, 'allenamento')
        return updated
      })
      return c.json(row, 200)
    },
  )
  .delete('/sessions/:id', zValidator('param', idParam), (c) => {
    const row = db.delete(workoutSessions).where(mineSession(c.req.valid('param').id)).returning().get()
    if (!row) return c.json({ error: 'not_found' }, 404)
    // Last session of the day gone: back to a normal day.
    const others = db
      .select({ id: workoutSessions.id })
      .from(workoutSessions)
      .where(and(eq(workoutSessions.userId, USER_ID), eq(workoutSessions.date, row.date)))
      .get()
    db.transaction((tx) => touchDay(tx, row.date, others ? undefined : 'normale'))
    return c.json({ ok: true }, 200)
  })

  // --- progress: weekly volume per muscle, km, records
  .get('/stats', zValidator('query', z.object({ from: isoDate, to: isoDate })), (c) => {
    const { from, to } = c.req.valid('query')
    const rows = db
      .select({
        date: workoutSessions.date,
        sessionId: workoutSessions.id,
        kind: exercises.kind,
        muscles: exercises.muscles,
        reps: workoutSets.reps,
        loadKg: workoutSets.loadKg,
        durationMin: workoutSets.durationMin,
        distanceKm: workoutSets.distanceKm,
      })
      .from(workoutSets)
      .innerJoin(workoutSessions, eq(workoutSessions.id, workoutSets.sessionId))
      .innerJoin(exercises, eq(exercises.id, workoutSets.exerciseId))
      .where(and(eq(workoutSets.userId, USER_ID), gte(workoutSessions.date, from), lte(workoutSessions.date, to)))
      .all()

    const sessions = new Set(rows.map((r) => r.sessionId)).size
    const setsPerMuscle: Record<string, number> = {}
    let tonnage = 0
    let km = 0
    let cardioMin = 0
    for (const r of rows) {
      if (r.kind === 'cardio') {
        km += r.distanceKm ?? 0
        cardioMin += r.durationMin ?? 0
        continue
      }
      for (const m of r.muscles) setsPerMuscle[m] = (setsPerMuscle[m] ?? 0) + 1
      tonnage += (r.reps ?? 0) * (r.loadKg ?? 0)
    }

    // All-time records for loaded lifts: heaviest set and best estimated 1RM.
    const lifts = db
      .select({ exerciseId: workoutSets.exerciseId, name: exercises.name, reps: workoutSets.reps, loadKg: workoutSets.loadKg, date: workoutSessions.date })
      .from(workoutSets)
      .innerJoin(workoutSessions, eq(workoutSessions.id, workoutSets.sessionId))
      .innerJoin(exercises, eq(exercises.id, workoutSets.exerciseId))
      .where(and(eq(workoutSets.userId, USER_ID), eq(exercises.kind, 'pesi'), sql`${workoutSets.loadKg} > 0`, sql`${workoutSets.reps} > 0`))
      .all()
    const best = new Map<number, { exerciseId: number; name: string; loadKg: number; reps: number; e1rm: number; date: string }>()
    for (const l of lifts) {
      const e1rm = oneRepMax(l.loadKg!, l.reps!)
      const cur = best.get(l.exerciseId)
      if (!cur || e1rm > cur.e1rm) best.set(l.exerciseId, { exerciseId: l.exerciseId, name: l.name, loadKg: l.loadKg!, reps: l.reps!, e1rm, date: l.date })
    }

    return c.json({
      sessions,
      setsPerMuscle,
      tonnage: Math.round(tonnage),
      km: Math.round(km * 10) / 10,
      cardioMin: Math.round(cardioMin),
      records: [...best.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12),
    })
  })
