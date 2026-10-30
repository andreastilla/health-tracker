import { useState } from 'react'
import { useProducts, type Product } from '@/web/lib/products'
import { Input } from './ui'

// Catalog search that hands back the tapped product.
export function ProductPicker({ onPick, placeholder = 'Aggiungi prodotto dal catalogo' }: { onPick: (p: Product) => void; placeholder?: string }) {
  const [q, setQ] = useState('')
  const { data } = useProducts(q.trim())
  const hits = q.trim() ? (data ?? []).slice(0, 8) : []

  return (
    <div className="space-y-1">
      <Input type="search" placeholder={placeholder} value={q} onChange={(e) => setQ(e.target.value)} />
      {q.trim() && (
        <ul className="divide-y divide-neutral-100 rounded-lg border border-neutral-200">
          {hits.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className="w-full px-3 py-2.5 text-left"
                onClick={() => {
                  onPick(p)
                  setQ('')
                }}
              >
                {p.name}
                {p.brand && <span className="text-neutral-500"> · {p.brand}</span>}
              </button>
            </li>
          ))}
          {hits.length === 0 && <li className="px-3 py-2.5 text-sm text-neutral-500">Nessun prodotto: crealo dal Catalogo.</li>}
        </ul>
      )}
    </div>
  )
}
