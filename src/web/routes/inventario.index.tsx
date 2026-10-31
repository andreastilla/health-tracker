import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { Segmented } from '@/web/components/ui'
import { LOCATIONS, formatQty, isLow, useStock } from '@/web/lib/stock'

export const Route = createFileRoute('/inventario/')({ component: Inventory })

function Inventory() {
  const { data, isLoading } = useStock()
  const [filter, setFilter] = useState<'all' | 'low'>('all')

  // "Running low" looks at the product across all locations, not at a single shelf.
  const totals = new Map<number, number>()
  for (const r of data ?? []) totals.set(r.productId, (totals.get(r.productId) ?? 0) + r.quantity)
  const rows = (data ?? []).filter((r) =>
    filter === 'low' ? isLow(totals.get(r.productId)!, r) : r.quantity > 0,
  )

  return (
    <section className="space-y-4">
      <header className="flex items-center justify-between">
        <h1>Frigo</h1>
        <div className="flex gap-2">
          <Link to="/catalogo" className="rounded-full bg-neutral-100 px-4 py-2 text-xs font-bold tracking-wide uppercase">
            Catalogo
          </Link>
          <Link to="/scanner" className="rounded-full bg-accent-600 px-4 py-2 text-xs font-bold tracking-wide text-white uppercase">
            + Spesa
          </Link>
        </div>
      </header>

      <Segmented
        value={filter}
        options={[
          { value: 'all', label: 'Tutto' },
          { value: 'low', label: 'In esaurimento' },
        ]}
        onChange={setFilter}
      />

      {isLoading ? (
        <p className="text-sm text-neutral-500">Caricamento…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-neutral-500">
          {filter === 'low' ? 'Niente in esaurimento.' : 'Inventario vuoto: aggiungi la spesa.'}
        </p>
      ) : (
        LOCATIONS.map(({ value, label }) => {
          const here = rows.filter((r) => r.location === value)
          if (!here.length) return null
          return (
            <div key={value}>
              <h2 className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">{label}</h2>
              <ul className="divide-y divide-neutral-200">
                {here.map((r) => (
                  <li key={r.id}>
                    <Link to="/inventario/$productId" params={{ productId: String(r.productId) }} className="flex items-center gap-3 py-3">
                      {r.imageUrl ? (
                        <img src={r.imageUrl} alt="" className="size-10 rounded object-contain" />
                      ) : (
                        <div className="size-10 rounded bg-neutral-100" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">
                          {r.name}
                          {r.brand && <span className="font-normal text-neutral-500"> · {r.brand}</span>}
                        </p>
                        <p className={r.quantity > 0 ? 'text-xs text-neutral-500' : 'text-xs text-red-600'}>
                          {r.quantity > 0 ? formatQty(r.quantity, r) : 'Finito'}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )
        })
      )}
    </section>
  )
}
