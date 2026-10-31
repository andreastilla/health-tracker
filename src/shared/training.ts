// Training rules computed by code (progression, estimates). The AI coach proposes programs;
// it does not decide the next load.

export type ExerciseKind = 'pesi' | 'corpo_libero' | 'cardio'

export const KIND_LABELS: Record<ExerciseKind, string> = { pesi: 'Pesi', corpo_libero: 'Corpo libero', cardio: 'Cardio' }

export const MUSCLES = ['petto', 'dorso', 'spalle', 'bicipiti', 'tricipiti', 'quadricipiti', 'femorali', 'glutei', 'polpacci', 'core'] as const

export type Target = {
  sets: number | null
  repsMin: number | null
  repsMax: number | null
  targetLoadKg: number | null
}

export type DoneSet = { reps: number | null; loadKg: number | null }

export type Suggestion = { loadKg: number | null; reps: number | null; note: string }

const roundTo = (n: number, step: number) => Math.round(n / step) * step

/**
 * Double progression for weights: when every target set reached the top of the rep range,
 * add load (+2.5 kg, or +5% rounded to 2.5 kg on compound lifts); otherwise keep the load and
 * chase reps. Bodyweight: more reps, then a harder variant.
 */
export function progression(kind: ExerciseKind, compound: boolean, target: Target, last: DoneSet[]): Suggestion {
  const top = target.repsMax ?? target.repsMin
  if (!last.length) {
    return { loadKg: target.targetLoadKg, reps: top, note: 'Prima volta: scegli un carico con cui chiudi tutte le serie con 1–2 ripetizioni di margine.' }
  }
  const sets = target.sets ?? last.length
  const lastLoad = Math.max(...last.map((s) => s.loadKg ?? 0))
  const allTop = top !== null && last.length >= sets && last.every((s) => (s.reps ?? 0) >= top)

  if (kind === 'corpo_libero' || lastLoad === 0) {
    if (allTop) return { loadKg: null, reps: (top ?? 0) + 2, note: 'Tutte le serie al massimo: aggiungi 2 ripetizioni o passa a una variante più difficile.' }
    return { loadKg: null, reps: top, note: `Obiettivo: ${top} ripetizioni in tutte le serie.` }
  }
  if (allTop) {
    const step = compound ? Math.max(2.5, roundTo(lastLoad * 0.05, 2.5)) : 2.5
    return { loadKg: lastLoad + step, reps: target.repsMin ?? top, note: `Tutte le serie a ${top}: +${step} kg.` }
  }
  return { loadKg: lastLoad, reps: top, note: `Stesso carico, punta a ${top} ripetizioni in tutte le serie.` }
}

// Cardio: weekly volume grows at most 10%.
export const nextWeekKmCap = (lastWeekKm: number) => Math.round(lastWeekKm * 1.1 * 10) / 10

// Epley estimate of the one-rep max.
export const oneRepMax = (loadKg: number, reps: number) => (reps <= 1 ? loadKg : Math.round(loadKg * (1 + reps / 30) * 10) / 10)

// METs for the kcal estimate; net of resting (MET - 1) so it can be added to the daily need.
const MET: Record<ExerciseKind, number> = { pesi: 5, corpo_libero: 4, cardio: 8 }

/**
 * Estimated kcal burned above resting. Running uses speed when known (MET ≈ 1.6 × km/h,
 * clamped to 6–14); everything else a flat MET for the session's dominant kind.
 */
export function sessionKcal(kind: ExerciseKind, minutes: number, weightKg: number, runKm?: number | null) {
  let met = MET[kind]
  if (kind === 'cardio' && runKm && minutes > 0) met = Math.min(14, Math.max(6, (runKm / (minutes / 60)) * 1.6))
  return Math.round((met - 1) * weightKg * (minutes / 60))
}

// "5:45/km" from km and minutes.
export function pace(km: number, minutes: number) {
  if (!km) return null
  const perKm = minutes / km
  const m = Math.floor(perKm)
  const s = Math.round((perKm - m) * 60)
  return `${s === 60 ? m + 1 : m}:${String(s === 60 ? 0 : s).padStart(2, '0')}/km`
}
