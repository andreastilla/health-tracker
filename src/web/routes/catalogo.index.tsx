import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { Input, Macros } from '@/web/components/ui'
import { useProducts } from '@/web/lib/products'

export const Route = createFileRoute('/catalogo/')({ component: Catalog })

function Catalog() {
  const [q, setQ] = useState('')
  const { data, isLoading } = useProducts(q)

  return (
    <section className="space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Catalogo</h1>
        <div className="flex gap-2">
          <Link to="/scanner" className="rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium">
            Scansiona
          </Link>
          <Link to="/catalogo/nuovo" className="rounded-lg bg-accent-600 px-3 py-2 text-sm font-medium text-white">
            + Nuovo
          </Link>
        </div>
      </header>

      <Input type="search" placeholder="Cerca per nome, marca o barcode" value={q} onChange={(e) => setQ(e.target.value)} />

      {isLoading ? (
        <p className="text-sm text-neutral-500">Caricamento…</p>
      ) : data?.length ? (
        <ul className="divide-y divide-neutral-100">
          {data.map((p) => (
            <li key={p.id}>
              <Link to="/catalogo/$id" params={{ id: String(p.id) }} className="flex items-center gap-3 py-3">
                {p.imageUrl ? (
                  <img src={p.imageUrl} alt="" className="size-10 rounded object-contain" />
                ) : (
                  <div className="size-10 rounded bg-neutral-100" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {p.name}
                    {p.brand && <span className="font-normal text-neutral-500"> · {p.brand}</span>}
                  </p>
                  <Macros {...p} />
                  <span className="text-xs text-neutral-400"> / 100 {p.baseUnit}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-neutral-500">{q ? 'Nessun prodotto trovato.' : 'Catalogo vuoto: scansiona il primo prodotto.'}</p>
      )}
    </section>
  )
}
