import { Link, createFileRoute } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { BarcodeScanner } from '@/web/components/BarcodeScanner'
import { ProductForm } from '@/web/components/ProductForm'
import { Button, Input, Macros } from '@/web/components/ui'
import { lookupBarcode, useSaveProduct, type Product } from '@/web/lib/products'

export const Route = createFileRoute('/scanner')({ component: Scanner })

function Scanner() {
  const [manual, setManual] = useState('')
  const [saved, setSaved] = useState<Product | null>(null)
  const lookup = useMutation({ mutationFn: lookupBarcode })
  const save = useSaveProduct()

  const scan = (code: string) => {
    setSaved(null)
    save.reset()
    lookup.mutate(code)
  }
  const reset = () => {
    setSaved(null)
    save.reset()
    lookup.reset()
  }
  const submitManual = (e: FormEvent) => {
    e.preventDefault()
    if (/^\d{6,14}$/.test(manual)) scan(manual)
  }

  const result = lookup.data
  const active = lookup.isIdle

  return (
    <section className="space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Scanner</h1>
        <Link to="/catalogo" className="text-sm text-neutral-500">
          Catalogo →
        </Link>
      </header>

      {active && (
        <>
          <BarcodeScanner onDetected={scan} />
          <form onSubmit={submitManual} className="flex gap-2">
            <Input inputMode="numeric" placeholder="o inserisci il barcode" value={manual} onChange={(e) => setManual(e.target.value)} />
            <Button type="submit" variant="secondary">
              Cerca
            </Button>
          </form>
        </>
      )}

      {lookup.isPending && <p className="text-sm text-neutral-500">Cerco {lookup.variables}…</p>}
      {lookup.isError && <p className="text-sm text-red-600">{lookup.error.message}</p>}

      {saved && (
        <div className="space-y-1 rounded-lg bg-green-50 p-3">
          <p className="font-medium">Salvato: {saved.name}</p>
          <Macros {...saved} />
        </div>
      )}

      {result?.found === 'local' && (
        <div className="space-y-1 rounded-lg border border-neutral-200 p-3">
          <p className="text-xs uppercase text-neutral-400">Già in catalogo</p>
          <Link to="/catalogo/$id" params={{ id: String(result.product.id) }} className="font-medium underline">
            {result.product.name}
          </Link>
          <div>
            <Macros {...result.product} />
          </div>
        </div>
      )}

      {result && result.found !== 'local' && !saved && (
        <div className="space-y-3">
          <p className="rounded-lg bg-neutral-50 p-3 text-sm text-neutral-600">
            {result.found === 'openfoodfacts'
              ? [result.draft.kcal, result.draft.protein, result.draft.carbs, result.draft.fat].includes(null)
                ? 'Trovato su Open Food Facts, ma mancano dei valori nutrizionali: completali dall\'etichetta.'
                : 'Trovato su Open Food Facts: controlla i valori e salva.'
              : result.error
                ? `Open Food Facts non raggiungibile (${result.error}): inserisci i dati a mano.`
                : 'Prodotto non trovato: inserisci i dati a mano.'}
          </p>
          <ProductForm
            initial={result.found === 'openfoodfacts' ? result.draft : { barcode: result.barcode }}
            submitting={save.isPending}
            error={save.error?.message}
            onSubmit={(input) => save.mutate(input, { onSuccess: setSaved })}
          />
        </div>
      )}

      {!active && !lookup.isPending && (
        <Button className="w-full" variant={result?.found !== 'local' && !saved ? 'secondary' : 'primary'} onClick={reset}>
          {result?.found !== 'local' && !saved ? 'Annulla' : 'Scansiona un altro prodotto'}
        </Button>
      )}
    </section>
  )
}
