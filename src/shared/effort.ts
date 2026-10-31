// Perceived effort of a session (RPE 1–10) in words: shown wherever a fatigue value appears.
export const EFFORT: { label: string; hint: string }[] = [
  { label: 'Molto facile', hint: 'Potresti andare avanti per ore' },
  { label: 'Facile', hint: 'Respiro tranquillo, parli senza fatica' },
  { label: 'Leggera', hint: 'Ti sei scaldato, chiacchieri ancora bene' },
  { label: 'Moderata', hint: 'Respiro più profondo, frasi intere' },
  { label: 'Moderata', hint: 'La senti, ma la reggi a lungo' },
  { label: 'Impegnativa', hint: 'Respiro affannoso, poche parole' },
  { label: 'Dura', hint: 'Parlare costa fatica, ancora sotto controllo' },
  { label: 'Molto dura', hint: 'Al limite di quello che puoi sostenere' },
  { label: 'Estrema', hint: 'Quasi al massimo, qualche parola a fatica' },
  { label: 'Massimale', hint: 'Hai dato tutto quello che avevi' },
]

export function effortOf(rpe: number | null | undefined) {
  if (rpe == null) return null
  const v = Math.min(10, Math.max(1, Math.round(rpe)))
  return { value: v, ...EFFORT[v - 1]! }
}
