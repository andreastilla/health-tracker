// Parse user input, accepting Italian decimal commas. Empty or invalid → null.
export function parseDecimal(v: string) {
  const n = Number(v.replace(',', '.'))
  return v.trim() === '' || !Number.isFinite(n) ? null : n
}
