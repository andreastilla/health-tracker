import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { downscaleImage } from '@/web/lib/image'
import { readLabel, type ProductInput } from '@/web/lib/products'
import { Button, Field, Input } from './ui'

type Draft = Partial<{ [K in keyof ProductInput]: ProductInput[K] | null }>

const NUMERIC = ['kcal', 'protein', 'carbs', 'fat', 'fiber', 'sugar', 'salt', 'pieceSize', 'packageSize'] as const
const REQUIRED = new Set(['kcal', 'protein', 'carbs', 'fat'])

type FormState = Record<(typeof NUMERIC)[number] | 'name' | 'brand' | 'barcode' | 'pieceLabel', string> & {
  baseUnit: 'g' | 'ml'
}

const toState = (d: Draft): FormState => {
  const s = (v: unknown) => (v === null || v === undefined ? '' : String(v))
  return {
    name: s(d.name),
    brand: s(d.brand),
    barcode: s(d.barcode),
    pieceLabel: s(d.pieceLabel),
    baseUnit: d.baseUnit ?? 'g',
    ...(Object.fromEntries(NUMERIC.map((k) => [k, s(d[k])])) as Record<(typeof NUMERIC)[number], string>),
  }
}

// Accept Italian decimal commas.
const parseNum = (v: string) => (v.trim() === '' ? null : Number(v.replace(',', '.')))

export function ProductForm({
  initial,
  onSubmit,
  submitting,
  error,
}: {
  initial: Draft
  onSubmit: (input: ProductInput) => void
  submitting?: boolean
  error?: string | null
}) {
  const [f, setF] = useState(() => toState(initial))
  const set = (k: keyof FormState) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }))
  const unit = f.baseUnit

  const label = useMutation({
    mutationFn: async (file: File) => readLabel(await downscaleImage(file)),
    onSuccess: (r) => {
      if (!r.found) return
      // Only overwrite fields the label actually shows; keep what the user (or OFF) already has otherwise.
      const read = { kcal: r.kcal, protein: r.protein, carbs: r.carbs, fat: r.fat, fiber: r.fiber, sugar: r.sugar, salt: r.salt }
      setF((p) => ({
        ...p,
        ...(r.basis ? { baseUnit: r.basis === '100ml' ? 'ml' : 'g' } : {}),
        ...Object.fromEntries(Object.entries(read).filter(([, v]) => v !== null).map(([k, v]) => [k, String(v)])),
      }))
    },
  })
  const onLabelPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) label.mutate(file)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const nums = Object.fromEntries(NUMERIC.map((k) => [k, parseNum(f[k])]))
    onSubmit({
      name: f.name,
      brand: f.brand || null,
      barcode: f.barcode || null,
      source: initial.source ?? 'manual',
      baseUnit: f.baseUnit,
      pieceLabel: f.pieceLabel || null,
      imageUrl: initial.imageUrl ?? null,
      ...nums,
    } as ProductInput)
  }

  const num = (k: (typeof NUMERIC)[number]) => (
    <Input inputMode="decimal" value={f[k]} onChange={set(k)} required={REQUIRED.has(k)} pattern="[0-9]*[.,]?[0-9]*" />
  )

  return (
    <form onSubmit={submit} className="space-y-5">
      {initial.imageUrl && <img src={initial.imageUrl} alt="" className="h-28 rounded-lg object-contain" />}

      <div className="space-y-3">
        <Field label="Nome">
          <Input value={f.name} onChange={set('name')} required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Marca">
            <Input value={f.brand} onChange={set('brand')} />
          </Field>
          <Field label="Barcode">
            <Input inputMode="numeric" value={f.barcode} onChange={set('barcode')} pattern="\d{6,14}" />
          </Field>
        </div>
        <Field label="Unità">
          <div className="flex gap-2">
            {(['g', 'ml'] as const).map((u) => (
              <Button
                key={u}
                type="button"
                variant={f.baseUnit === u ? 'primary' : 'secondary'}
                onClick={() => setF((p) => ({ ...p, baseUnit: u }))}
              >
                {u}
              </Button>
            ))}
          </div>
        </Field>
      </div>

      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-semibold">Valori per 100 {unit}</legend>
        <label className="block">
          <input type="file" accept="image/*" capture="environment" className="hidden" onChange={onLabelPhoto} />
          <Button type="button" variant="secondary" className="pointer-events-none w-full" disabled={label.isPending}>
            {label.isPending ? 'Leggo l\'etichetta…' : 'Fotografa l\'etichetta nutrizionale'}
          </Button>
        </label>
        {label.isError && <p className="text-sm text-red-600">{label.error.message}</p>}
        {label.data && !label.data.found && (
          <p className="text-sm text-amber-700">Nessuna tabella nutrizionale leggibile: riprova più vicino e con più luce.</p>
        )}
        {label.data?.found && <p className="text-sm text-accent-700">Valori letti dall'etichetta: controllali prima di salvare.</p>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kcal">{num('kcal')}</Field>
          <Field label="Proteine" hint="g">{num('protein')}</Field>
          <Field label="Carboidrati" hint="g">{num('carbs')}</Field>
          <Field label="Grassi" hint="g">{num('fat')}</Field>
          <Field label="Fibre" hint="g">{num('fiber')}</Field>
          <Field label="Zuccheri" hint="g">{num('sugar')}</Field>
          <Field label="Sale" hint="g">{num('salt')}</Field>
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-semibold">Porzioni</legend>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Confezione" hint={unit}>{num('packageSize')}</Field>
          <div />
          <Field label="Nome pezzo" hint="es. vasetto, uovo">
            <Input value={f.pieceLabel} onChange={set('pieceLabel')} />
          </Field>
          <Field label="Peso pezzo" hint={unit}>{num('pieceSize')}</Field>
        </div>
      </fieldset>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <Button type="submit" disabled={submitting} className="w-full">
        {submitting ? 'Salvataggio…' : 'Salva prodotto'}
      </Button>
    </form>
  )
}
