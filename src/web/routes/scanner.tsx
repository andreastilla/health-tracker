import { Link, createFileRoute } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import { useState, type ComponentProps, type FormEvent } from 'react'
import { AddToStock } from '@/web/components/AddToStock'
import { BarcodeScanner } from '@/web/components/BarcodeScanner'
import { ProductForm } from '@/web/components/ProductForm'
import { Button, Input } from '@/web/components/ui'
import { lookupBarcode, useProducts, useSaveProduct, type Product } from '@/web/lib/products'
import type { Location } from '@/web/lib/stock'

export const Route = createFileRoute('/scanner')({ component: Shopping })

// Burst mode: scan (or search) → product → quantity → back to scanning.
type Step =
  | { kind: 'scan' }
  | { kind: 'form'; initial: ComponentProps<typeof ProductForm>['initial']; note: string }
  | { kind: 'qty'; product: Product }

function Shopping() {
  const [step, setStep] = useState<Step>({ kind: 'scan' })
  const [location, setLocation] = useState<Location>('frigo')
  const [added, setAdded] = useState<string[]>([])
  const [manual, setManual] = useState('')
  const [q, setQ] = useState('')
  const search = useProducts(q.trim())
  const save = useSaveProduct()

  const lookup = useMutation({
    mutationFn: lookupBarcode,
    onSuccess: (r) => {
      if (r.found === 'local') return setStep({ kind: 'qty', product: r.product })
      const note =
        r.found === 'openfoodfacts'
          ? [r.draft.kcal, r.draft.protein, r.draft.carbs, r.draft.fat].includes(null)
            ? "Trovato su Open Food Facts, ma mancano dei valori nutrizionali: completali dall'etichetta."
            : 'Trovato su Open Food Facts: controlla i valori e salva.'
          : r.error
            ? `Open Food Facts non raggiungibile (${r.error}): inserisci i dati a mano.`
            : 'Prodotto non trovato: inserisci i dati a mano.'
      setStep({ kind: 'form', initial: r.found === 'openfoodfacts' ? r.draft : { barcode: r.barcode }, note })
    },
  })

  const reset = () => {
    save.reset()
    lookup.reset()
    setManual('')
    setQ('')
    setStep({ kind: 'scan' })
  }
  const submitManual = (e: FormEvent) => {
    e.preventDefault()
    if (/^\d{6,14}$/.test(manual)) lookup.mutate(manual)
  }

  const scanning = step.kind === 'scan' && !lookup.isPending

  return (
    <section className="space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Spesa</h1>
        <Link to="/inventario" className="text-sm text-neutral-500">
          Frigo →
        </Link>
      </header>

      {added.length > 0 && (
        <ul className="space-y-1 rounded-lg bg-accent-50 p-3 text-sm text-accent-800">
          {added.map((m, i) => (
            <li key={i}>✓ {m}</li>
          ))}
        </ul>
      )}

      {scanning && (
        <>
          <BarcodeScanner onDetected={(code) => lookup.mutate(code)} />
          <form onSubmit={submitManual} className="flex gap-2">
            <Input inputMode="numeric" placeholder="o inserisci il barcode" value={manual} onChange={(e) => setManual(e.target.value)} />
            <Button type="submit" variant="secondary">
              Cerca
            </Button>
          </form>
          <div className="space-y-2">
            <Input type="search" placeholder="Senza barcode? Cerca per nome" value={q} onChange={(e) => setQ(e.target.value)} />
            {q.trim() && (
              <ul className="divide-y divide-neutral-100 rounded-lg border border-neutral-200">
                {search.data?.map((p) => (
                  <li key={p.id}>
                    <button type="button" className="w-full px-3 py-2.5 text-left" onClick={() => setStep({ kind: 'qty', product: p })}>
                      {p.name}
                      {p.brand && <span className="text-neutral-500"> · {p.brand}</span>}
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    className="w-full px-3 py-2.5 text-left font-medium text-accent-700"
                    onClick={() => setStep({ kind: 'form', initial: { name: q.trim() }, note: 'Nuovo prodotto: inserisci i valori per 100 g/ml.' })}
                  >
                    + Crea "{q.trim()}"
                  </button>
                </li>
              </ul>
            )}
          </div>
        </>
      )}

      {lookup.isPending && <p className="text-sm text-neutral-500">Cerco {lookup.variables}…</p>}
      {lookup.isError && <p className="text-sm text-red-600">{lookup.error.message}</p>}

      {step.kind === 'form' && (
        <div className="space-y-3">
          <p className="rounded-lg bg-neutral-50 p-3 text-sm text-neutral-600">{step.note}</p>
          <ProductForm
            initial={step.initial}
            submitting={save.isPending}
            error={save.error?.message}
            onSubmit={(input) => save.mutate(input, { onSuccess: (product) => setStep({ kind: 'qty', product }) })}
          />
          <Button className="w-full" variant="secondary" onClick={reset}>
            Annulla
          </Button>
        </div>
      )}

      {step.kind === 'qty' && (
        <AddToStock
          key={step.product.id}
          product={step.product}
          location={location}
          onLocationChange={setLocation}
          onDone={(m) => {
            setAdded((a) => [m, ...a])
            reset()
          }}
          onSkip={reset}
        />
      )}
    </section>
  )
}
