import { macrosFor, type Macros as MacroValues } from '@/shared/nutrition'
import type { Product } from '@/web/lib/products'
import type { Measured } from '@/web/lib/stock'
import { ProductPicker } from './ProductPicker'
import { QuantityInput } from './QuantityInput'
import { Macros } from './ui'

export type ItemRow = Measured & { key: number; productId: number; name: string; quantity: number | null; per100: MacroValues }

let nextKey = 0

export const rowFromProduct = (p: Product, quantity: number | null = p.pieceSize ?? 100): ItemRow => ({
  key: nextKey++,
  productId: p.id,
  name: p.name,
  baseUnit: p.baseUnit,
  packageSize: p.packageSize,
  pieceLabel: p.pieceLabel,
  pieceSize: p.pieceSize,
  per100: { kcal: p.kcal, protein: p.protein, carbs: p.carbs, fat: p.fat },
  quantity,
})

export const rowsFromItems = (items: Omit<ItemRow, 'key'>[]): ItemRow[] => items.map((i) => ({ ...i, key: nextKey++ }))

export const rowMacros = (r: ItemRow) => macrosFor(r.per100, r.quantity ?? 0)

export const rowsValid = (rows: ItemRow[]) => rows.length > 0 && rows.every((r) => r.quantity && r.quantity > 0)

// Editable list of products with quantities, plus a catalog search to add more.
export function ItemsEditor({ rows, onChange }: { rows: ItemRow[]; onChange: (rows: ItemRow[]) => void }) {
  return (
    <div className="space-y-3">
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.key} className="space-y-2 rounded-lg border border-neutral-200 p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-medium">{r.name}</p>
                <Macros {...rowMacros(r)} />
              </div>
              <button type="button" className="text-sm text-red-600" onClick={() => onChange(rows.filter((x) => x.key !== r.key))}>
                Togli
              </button>
            </div>
            <QuantityInput
              product={r}
              initial={r.quantity ? { amount: r.quantity, unit: 'base' } : undefined}
              onChange={(q) => onChange(rows.map((x) => (x.key === r.key ? { ...x, quantity: q } : x)))}
            />
          </li>
        ))}
      </ul>
      <ProductPicker onPick={(p) => onChange([...rows, rowFromProduct(p)])} />
    </div>
  )
}
