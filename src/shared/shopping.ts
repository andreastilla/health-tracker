// Shopping list from a plan's weekly schedule: what the scheduled meals need, minus what is at home.

export type ShopProduct = {
  productId: number
  name: string
  baseUnit: 'g' | 'ml'
  pieceLabel: string | null
  pieceSize: number | null
}

export type ShopLine = ShopProduct & {
  aisle: string
  // In base units: needed by the chosen days, at home now, still to buy (never negative).
  need: number
  have: number
  toBuy: number
}

type Option = { id: number; items: (ShopProduct & { quantity: number })[] }
type Cell = { weekday: number; mealOptionId: number }

export function shoppingList(
  options: Option[],
  schedule: Cell[],
  weekdays: number[],
  stock: Map<number, number>,
  aisleOf: (name: string) => string,
): ShopLine[] {
  const byId = new Map(options.map((o) => [o.id, o]))
  const days = new Set(weekdays)
  const need = new Map<number, ShopProduct & { need: number }>()
  for (const cell of schedule) {
    if (!days.has(cell.weekday)) continue
    for (const { quantity, productId, name, baseUnit, pieceLabel, pieceSize } of byId.get(cell.mealOptionId)?.items ?? []) {
      const p = { productId, name, baseUnit, pieceLabel, pieceSize }
      const line = need.get(p.productId) ?? { ...p, need: 0 }
      line.need += quantity
      need.set(p.productId, line)
    }
  }
  return [...need.values()]
    .map((l) => {
      const have = Math.max(0, stock.get(l.productId) ?? 0)
      return {
        ...l,
        aisle: aisleOf(l.name),
        have,
        toBuy: Math.max(0, l.need - have),
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'it'))
}

const num = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2 })

// Foods bought by the piece, with their plural. Others (bread slices, spoonfuls, scoops) are
// bought by weight.
const PIECES: Record<string, string> = {
  albicocca: 'albicocche',
  arancia: 'arance',
  banana: 'banane',
  caco: 'cachi',
  kiwi: 'kiwi',
  mandarino: 'mandarini',
  mela: 'mele',
  mozzarella: 'mozzarelle',
  pera: 'pere',
  pesca: 'pesche',
  piadina: 'piadine',
  uovo: 'uova',
  vasetto: 'vasetti',
  wrap: 'wrap',
}

// What to ask for at the counter: whole pieces when the food is bought that way ("6 uova"),
// otherwise grams/ml rounded up (10 g under 200, then 50 g), kilos/litres from 1000.
export function shopAmount(q: number, p: Pick<ShopProduct, 'baseUnit' | 'pieceLabel' | 'pieceSize'>) {
  if (q <= 0) return '—'
  if (p.pieceSize && p.pieceLabel && PIECES[p.pieceLabel]) {
    const n = Math.max(1, Math.ceil(q / p.pieceSize - 0.1))
    return `${n} ${n === 1 ? p.pieceLabel : PIECES[p.pieceLabel]}`
  }
  const step = q < 200 ? 10 : 50
  const r = Math.ceil(q / step) * step
  if (r >= 1000) return `${num.format(r / 1000)} ${p.baseUnit === 'g' ? 'kg' : 'l'}`
  return `${r} ${p.baseUnit}`
}
