import { useState } from 'react'
import { parseDecimal } from '@/web/lib/num'
import { unitsFor, type Measured, type QtyUnit } from '@/web/lib/stock'
import { Input, Segmented } from './ui'

// Number + unit picker (conf. / pieces / g|ml). Reports the quantity in the product's base unit.
export function QuantityInput({
  product,
  initial,
  onChange,
  autoFocus,
}: {
  product: Measured
  initial?: { amount: number; unit: QtyUnit['key'] }
  onChange: (base: number | null) => void
  autoFocus?: boolean
}) {
  const units = unitsFor(product)
  const [unitKey, setUnitKey] = useState(initial?.unit ?? units[0].key)
  const [text, setText] = useState(initial ? String(initial.amount) : '')
  const unit = units.find((u) => u.key === unitKey) ?? units[0]

  const emit = (t: string, u: QtyUnit) => {
    const n = parseDecimal(t)
    onChange(n === null ? null : Math.round(n * u.size * 10) / 10)
  }

  return (
    <div className="space-y-2">
      <Input
        inputMode="decimal"
        value={text}
        autoFocus={autoFocus}
        onChange={(e) => {
          setText(e.target.value)
          emit(e.target.value, unit)
        }}
      />
      {units.length > 1 && (
        <Segmented
          value={unit.key}
          options={units.map((u) => ({ value: u.key, label: u.key === 'base' ? u.label : `${u.label} (${u.size} ${product.baseUnit})` }))}
          onChange={(k) => {
            const next = units.find((u) => u.key === k)!
            setUnitKey(k)
            emit(text, next)
          }}
        />
      )}
    </div>
  )
}
