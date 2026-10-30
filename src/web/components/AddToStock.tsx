import { useState, type FormEvent } from 'react'
import type { Product } from '@/web/lib/products'
import { LOCATIONS, formatQty, unitsFor, usePurchase, type Location } from '@/web/lib/stock'
import { QuantityInput } from './QuantityInput'
import { Button, Field, Macros, Segmented } from './ui'

// Second step of the shopping flow: how much of this product, and where it goes.
export function AddToStock({
  product,
  location,
  onLocationChange,
  onDone,
  onSkip,
}: {
  product: Product
  location: Location
  onLocationChange: (l: Location) => void
  onDone: (message: string) => void
  onSkip: () => void
}) {
  // Default to one of the coarsest unit: "1 conf." is the common case at the checkout.
  const unit = unitsFor(product)[0]
  const [qty, setQty] = useState<number | null>(unit.key === 'base' ? null : unit.size)
  const purchase = usePurchase()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!qty || qty <= 0) return
    purchase.mutate(
      { productId: product.id, location, quantity: qty },
      { onSuccess: () => onDone(`${product.name}: +${formatQty(qty, product)} in ${location}`) },
    )
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border border-neutral-200 p-3">
      <div className="flex items-center gap-3">
        {product.imageUrl && <img src={product.imageUrl} alt="" className="size-12 rounded object-contain" />}
        <div className="min-w-0">
          <p className="truncate font-medium">
            {product.name}
            {product.brand && <span className="font-normal text-neutral-500"> · {product.brand}</span>}
          </p>
          <Macros {...product} />
        </div>
      </div>
      <Field label="Quantità">
        <QuantityInput
          product={product}
          initial={unit.key === 'base' ? undefined : { amount: 1, unit: unit.key }}
          onChange={setQty}
          autoFocus={unit.key === 'base'}
        />
      </Field>
      <Field label="Dove">
        <Segmented value={location} options={LOCATIONS} onChange={onLocationChange} />
      </Field>
      {purchase.error && <p className="text-sm text-red-600">{purchase.error.message}</p>}
      <div className="flex gap-2">
        <Button type="button" variant="secondary" onClick={onSkip}>
          Salta
        </Button>
        <Button type="submit" className="flex-1" disabled={!qty || qty <= 0 || purchase.isPending}>
          Aggiungi{qty ? ` ${Math.round(qty)} ${product.baseUnit}` : ''}
        </Button>
      </div>
    </form>
  )
}
