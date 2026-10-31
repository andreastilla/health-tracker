import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { QuantityInput } from '@/web/components/QuantityInput'
import { Button } from '@/web/components/ui'
import { LOCATIONS, REASON_LABELS, formatQty, useAdjust, useStockDetail, type Location, type StockDetail } from '@/web/lib/stock'

export const Route = createFileRoute('/inventario/$productId')({ component: StockDetailPage })

const when = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

function StockDetailPage() {
  const productId = Number(Route.useParams().productId)
  const { data, isLoading, error } = useStockDetail(productId)

  if (isLoading) return <p className="text-sm text-neutral-500">Caricamento…</p>
  if (error || !data) return <p className="text-sm text-red-600">Prodotto non trovato.</p>

  const { product, items, movements } = data
  const total = items.reduce((s, i) => s + i.quantity, 0)

  return (
    <section className="space-y-5">
      <Link to="/inventario" className="text-sm text-neutral-500">
        ← Frigo
      </Link>
      <header>
        <h1 className="text-2xl font-bold">{product.name}</h1>
        <p className="text-sm text-neutral-500">
          Totale {formatQty(total, product)} ·{' '}
          <Link to="/catalogo/$id" params={{ id: String(product.id) }} className="underline">
            scheda prodotto
          </Link>
        </p>
      </header>

      <ul className="space-y-2">
        {LOCATIONS.map(({ value, label }) => (
          <LocationRow
            key={value}
            product={product}
            location={value}
            label={label}
            quantity={items.find((i) => i.location === value)?.quantity ?? 0}
          />
        ))}
      </ul>

      <div>
        <h2 className="mb-1 text-xs font-semibold uppercase tracking-wide text-neutral-400">Movimenti</h2>
        {movements.length === 0 ? (
          <p className="text-sm text-neutral-500">Nessun movimento.</p>
        ) : (
          <ul className="divide-y divide-neutral-100 text-sm">
            {movements.map((m) => (
              <li key={m.id} className="flex items-baseline justify-between gap-3 py-2">
                <span>
                  {REASON_LABELS[m.reason]} <span className="text-neutral-400">· {m.location}</span>
                </span>
                <span className="text-right">
                  <b className={m.delta >= 0 ? 'text-accent-700' : 'text-red-600'}>
                    {m.delta >= 0 ? '+' : '−'}
                    {Math.round(Math.abs(m.delta))} {product.baseUnit}
                  </b>
                  <span className="block text-xs text-neutral-400">{when.format(new Date(m.createdAt))}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

// One location with an inline "set to" correction (logged as a rettifica).
function LocationRow({
  product,
  location,
  label,
  quantity,
}: {
  product: StockDetail['product']
  location: Location
  label: string
  quantity: number
}) {
  const [editing, setEditing] = useState(false)
  const [next, setNext] = useState<number | null>(quantity)
  const adjust = useAdjust()

  return (
    <li className="rounded-lg border border-neutral-200 p-3">
      <div className="flex items-center justify-between">
        <span>
          <b className="font-medium">{label}</b>
          <span className="ml-2 text-sm text-neutral-500">{quantity > 0 ? formatQty(quantity, product) : '—'}</span>
        </span>
        {!editing && (
          <button type="button" className="text-sm text-accent-700" onClick={() => setEditing(true)}>
            Correggi
          </button>
        )}
      </div>
      {editing && (
        <form
          className="mt-3 space-y-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (next === null || next < 0) return
            adjust.mutate({ productId: product.id, location, quantity: next }, { onSuccess: () => setEditing(false) })
          }}
        >
          <QuantityInput product={product} initial={{ amount: quantity, unit: 'base' }} onChange={setNext} autoFocus />
          {adjust.error && <p className="text-sm text-red-600">{adjust.error.message}</p>}
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={() => setEditing(false)}>
              Annulla
            </Button>
            <Button type="submit" className="flex-1" disabled={next === null || adjust.isPending}>
              Salva
            </Button>
          </div>
        </form>
      )}
    </li>
  )
}
