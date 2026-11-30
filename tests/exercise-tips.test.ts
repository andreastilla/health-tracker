import { describe, expect, test } from 'bun:test'
import { and, eq, ne } from 'drizzle-orm'
import { db } from '@/server/db/client'
import { exercises } from '@/server/db/schema'
import { seedExercises } from '@/server/exercise-seed'
import { EXERCISE_TIPS, exerciseTips } from '@/shared/exercise-tips'

describe('exercise tips', () => {
  seedExercises(1)
  const catalog = db
    .select({ name: exercises.name })
    .from(exercises)
    .where(and(eq(exercises.userId, 1), ne(exercises.kind, 'cardio')))
    .all()
    .map((e) => e.name)

  test('every strength and bodyweight exercise of the catalog has its tips', () => {
    expect(catalog.filter((n) => !exerciseTips(n))).toEqual([])
  })

  test('tips are keyed by names that exist in the catalog (a renamed exercise would lose them)', () => {
    expect(Object.keys(EXERCISE_TIPS).filter((n) => !catalog.includes(n))).toEqual([])
  })

  test('each one has a cue, a few steps and a few mistakes', () => {
    for (const [name, tips] of Object.entries(EXERCISE_TIPS)) {
      expect({ name, cue: tips.cue.length > 0 }).toEqual({ name, cue: true })
      expect({ name, steps: tips.how.length >= 3 && tips.how.length <= 5 }).toEqual({ name, steps: true })
      expect({ name, mistakes: tips.mistakes.length >= 2 && tips.mistakes.length <= 4 }).toEqual({ name, mistakes: true })
    }
  })

  test('exercises made by the person have none', () => {
    expect(exerciseTips('Il mio esercizio')).toBeNull()
  })
})
