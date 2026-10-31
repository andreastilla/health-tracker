import { z } from 'zod'
import { and, eq, inArray } from 'drizzle-orm'
import { db } from '../db/client'
import { exercises, type UserProfile } from '../db/schema'
import { createProgram, programExerciseInput, type ProgramInput } from '../training'
import { availableEquipment } from './context'

const USER_ID = 1

export const trainingOutput = z.object({
  explanation: z.string().min(1),
  program: z.object({
    name: z.string().min(1),
    goal: z.string().nullish(),
    weeks: z.number().int().min(1).max(52).nullish(),
    notes: z.string().nullish(),
    days: z
      .array(
        z.object({
          name: z.string().min(1),
          weekday: z.number().int().min(1).max(7).nullish(),
          exercises: z.array(programExerciseInput.extend({ exerciseId: z.number().int() })).min(1),
        }),
      )
      .min(1),
  }),
})

export type TrainingOutput = z.infer<typeof trainingOutput>
export type TrainingDraft = ProgramInput & { estimatedMinutes: number[] }

export const TRAINING_SYSTEM = `You are a strength & conditioning coach building a training program inside a personal app.
Hard rules:
- Use ONLY exercises from the EXERCISES list, referenced by numeric "exerciseId". Never invent ids.
- At most trainingDaysPerWeek days; every session must fit sessionMinutes (count ~45 s per set plus rest, plus warm-up).
- Respect injuries and limitations: avoid exercises that load an injured area, prefer safe alternatives, and mention it in notes.
- Match experience: beginners get few compound lifts, moderate volume, 8-12 reps, RPE 6-8; intermediate/advanced more volume and specificity.
- Weights/bodyweight: give sets, repsMin, repsMax, restSec; targetLoadKg only when recentLifts justify it (otherwise null: the app's progression handles loads).
- Cardio: give durationMin and/or distanceKm, cardioType (e.g. "fondo lento", "ripetute 6x400 m"), hrZone 1-5 and targetPace ("m:ss/km") when sensible. Weekly running volume must not grow more than 10% from recent weeks.
- Balance muscle groups across the week (push/pull/legs/core), alternate hard and easy days, give each day a clear name in Italian and a suggested weekday (1 = Monday) with rest days between hard sessions.
- Write "explanation" in Italian, 4-8 short sentences: structure, progression, how it fits the goal and limits. No medical claims.
Reply with ONE JSON object only, no prose, matching:
{"explanation": string, "program": {"name": string, "goal": string, "weeks": number, "notes": string, "days": [{"name": string, "weekday": 1-7, "exercises": [{"exerciseId": number, "sets": number|null, "repsMin": number|null, "repsMax": number|null, "targetLoadKg": number|null, "restSec": number|null, "durationMin": number|null, "distanceKm": number|null, "targetPace": string|null, "hrZone": number|null, "cardioType": string|null, "notes": string|null}]}]}}`

// Rough session length: ~45 s per set plus rest, cardio as planned, plus 10 min warm-up.
export function estimateMinutes(day: ProgramInput['days'][number], kinds: Map<number, string>) {
  let sec = 600
  for (const e of day.exercises) {
    if (kinds.get(e.exerciseId) === 'cardio') sec += (e.durationMin ?? (e.distanceKm ? e.distanceKm * 6.5 : 20)) * 60
    else sec += (e.sets ?? 3) * (45 + (e.restSec ?? 90))
  }
  return Math.round(sec / 60)
}

export function validateTraining(out: TrainingOutput, profile: UserProfile) {
  const problems: string[] = []
  const warnings: string[] = []
  const ids = [...new Set(out.program.days.flatMap((d) => d.exercises.map((e) => e.exerciseId)))]
  const catalog = new Map(
    (ids.length ? db.select().from(exercises).where(and(eq(exercises.userId, USER_ID), inArray(exercises.id, ids))).all() : []).map((e) => [e.id, e]),
  )
  const unknown = ids.filter((id) => !catalog.has(id))
  if (unknown.length) problems.push(`Unknown exerciseId(s): ${unknown.join(', ')}. Use only ids from EXERCISES.`)

  const allowed = availableEquipment(profile)
  if (allowed) {
    for (const e of catalog.values()) {
      const missing = e.equipment.filter((x) => !allowed.has(x))
      if (missing.length) problems.push(`"${e.name}" needs ${missing.join(', ')}, which the person does not have.`)
    }
  }
  if (out.program.days.length > profile.trainingDaysPerWeek)
    problems.push(`${out.program.days.length} days but the person trains at most ${profile.trainingDaysPerWeek} days a week.`)

  const days = out.program.days.map((d) => ({ ...d, exercises: d.exercises.filter((e) => catalog.has(e.exerciseId)) })).filter((d) => d.exercises.length)
  const kinds = new Map([...catalog.values()].map((e) => [e.id, e.kind]))
  const estimatedMinutes = days.map((d) => estimateMinutes(d, kinds))
  days.forEach((d, i) => {
    const m = estimatedMinutes[i]!
    if (m > profile.sessionMinutes * 1.25) problems.push(`Day "${d.name}" takes ~${m} min, the person has ${profile.sessionMinutes}: cut sets or exercises.`)
    else if (m > profile.sessionMinutes) warnings.push(`"${d.name}" dura circa ${m} minuti, poco sopra i ${profile.sessionMinutes} disponibili.`)
  })

  const draft: TrainingDraft = {
    name: out.program.name,
    goal: out.program.goal ?? null,
    weeks: out.program.weeks ?? null,
    notes: out.program.notes ?? null,
    days: days.map((d) => ({ name: d.name, weekday: d.weekday ?? null, exercises: d.exercises })),
    estimatedMinutes,
  }
  return { draft, problems, warnings }
}

export function applyTraining(d: TrainingDraft) {
  const { estimatedMinutes: _, ...input } = d
  return createProgram(input, 'ai', true).id
}
