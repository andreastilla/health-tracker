// The product fields needed to talk about quantities.
export type Measured = { baseUnit: 'g' | 'ml'; packageSize: number | null; pieceLabel: string | null; pieceSize: number | null }

export type QtyUnit = { key: 'base' | 'piece' | 'package'; label: string; size: number }

// Units a quantity can be entered in, coarsest first: packages, pieces, then grams/ml.
export function unitsFor(p: Measured): [QtyUnit, ...QtyUnit[]] {
  const units: [QtyUnit, ...QtyUnit[]] = [{ key: 'base', label: p.baseUnit, size: 1 }]
  if (p.pieceSize) units.unshift({ key: 'piece', label: p.pieceLabel || 'pz', size: p.pieceSize })
  if (p.packageSize) units.unshift({ key: 'package', label: 'conf.', size: p.packageSize })
  return units
}
