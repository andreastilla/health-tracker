import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMutation } from '@tanstack/react-query'
import { useState, type ComponentProps, type FormEvent } from 'react'
import { BarcodeScanner } from '@/web/components/BarcodeScanner'
import { ProductForm } from '@/web/components/ProductForm'
import { Button, Input, Loading } from '@/web/components/ui'
import { lookupBarcode, useSaveProduct } from '@/web/lib/products'

export const Route = createFileRoute('/scanner')({ component: Scanner })

// Barcode → product in the catalog: already there opens it, otherwise Open Food Facts fills the form.
function Scanner() {
  const navigate = useNavigate()
  const [form, setForm] = useState<{ initial: ComponentProps<typeof ProductForm>['initial']; note: string } | null>(null)
  const [manual, setManual] = useState('')
  const save = useSaveProduct()
  const open = (id: number) => navigate({ to: '/catalogo/$id', params: { id: String(id) }, replace: true })

  const lookup = useMutation({
    mutationFn: lookupBarcode,
    onSuccess: (r) => {
      if (r.found === 'local') return open(r.product.id)
      const note =
        r.found === 'openfoodfacts'
          ? [r.draft.kcal, r.draft.protein, r.draft.carbs, r.draft.fat].includes(null)
            ? "Trovato su Open Food Facts, ma mancano dei valori nutrizionali: completali dall'etichetta."
            : 'Trovato su Open Food Facts: controlla i valori e salva.'
          : r.error
            ? `Open Food Facts non raggiungibile (${r.error}): inserisci i dati a mano.`
            : 'Prodotto non trovato: inserisci i dati a mano.'
      setForm({ initial: r.found === 'openfoodfacts' ? r.draft : { barcode: r.barcode }, note })
    },
  })

  const submitManual = (e: FormEvent) => {
    e.preventDefault()
    if (/^\d{6,14}$/.test(manual)) lookup.mutate(manual)
  }

  return (
    <section className="space-y-4">
      <Link to="/catalogo" className="text-sm text-neutral-500">
        ← Catalogo
      </Link>
      <h1>Scansiona</h1>

      {!form && !lookup.isPending && (
        <>
          <BarcodeScanner onDetected={(code) => lookup.mutate(code)} />
          <form onSubmit={submitManual} className="flex gap-2">
            <Input inputMode="numeric" placeholder="o inserisci il barcode" value={manual} onChange={(e) => setManual(e.target.value)} />
            <Button type="submit" variant="secondary">
              Cerca
            </Button>
          </form>
        </>
      )}

      {lookup.isPending && <Loading size="sm" />}
      {lookup.isError && <p className="text-sm text-red-600">{lookup.error.message}</p>}

      {form && (
        <div className="space-y-3">
          <p className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-600">{form.note}</p>
          <ProductForm
            initial={form.initial}
            submitting={save.isPending}
            error={save.error?.message}
            onSubmit={(input) => save.mutate(input, { onSuccess: (product) => open(product.id) })}
          />
          <Button
            className="w-full"
            variant="secondary"
            onClick={() => {
              save.reset()
              lookup.reset()
              setForm(null)
            }}
          >
            Annulla
          </Button>
        </div>
      )}
    </section>
  )
}
