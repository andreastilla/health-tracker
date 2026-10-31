import { createFileRoute } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { shortDate } from '@/web/components/WeekPicker'
import { Button, Field, Input, Kicker } from '@/web/components/ui'
import { todayISO } from '@/web/lib/diary'
import { parseDecimal } from '@/web/lib/num'
import { MEASURE_LABELS, signed, useDeleteMeasurements, useMeasurements, useSaveMeasurements, type MeasureKey, type Measurement } from '@/web/lib/progress'

export const Route = createFileRoute('/progressi/misure')({ component: Measures })

const KEYS = Object.keys(MEASURE_LABELS) as MeasureKey[]
const fmt = (n: number) => n.toLocaleString('it-IT', { maximumFractionDigits: 1 })

function Measures() {
  const { data } = useMeasurements()
  const today = data?.find((m) => m.date === todayISO())
  return (
    <section className="space-y-6">
      <h1>Misure</h1>
      <p className="text-sm text-neutral-500">
        Misura sempre allo stesso modo: al mattino, a digiuno, metro aderente ma non stretto. Vita all'altezza dell'ombelico. Una volta ogni 1–2 settimane
        basta.
      </p>
      {data && <MeasureForm key={today?.updatedAt ?? 'new'} today={today} />}
      {data && data.length > 0 && <History rows={data} />}
    </section>
  )
}

function MeasureForm({ today }: { today?: Measurement }) {
  const save = useSaveMeasurements(todayISO())
  const [v, setV] = useState<Record<MeasureKey, string>>(
    () => Object.fromEntries(KEYS.map((k) => [k, today?.[k] != null ? String(today[k]) : ''])) as Record<MeasureKey, string>,
  )
  const submit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate(Object.fromEntries(KEYS.map((k) => [k, parseDecimal(v[k])])))
  }
  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl bg-neutral-50 p-5">
      <Kicker>{today ? 'Misure di oggi (modifica)' : 'Nuove misure di oggi'}</Kicker>
      <div className="grid grid-cols-3 gap-3">
        {KEYS.map((k) => (
          <Field key={k} label={MEASURE_LABELS[k].label} hint={MEASURE_LABELS[k].unit}>
            <Input inputMode="decimal" className="px-3" value={v[k]} onChange={(e) => setV((p) => ({ ...p, [k]: e.target.value }))} />
          </Field>
        ))}
      </div>
      {save.error && <p className="text-sm text-red-600">{save.error.message}</p>}
      {save.isSuccess && <p className="text-sm text-accent-700">Salvate.</p>}
      <Button type="submit" className="w-full" disabled={save.isPending || KEYS.every((k) => !parseDecimal(v[k]))}>
        Salva
      </Button>
    </form>
  )
}

// Newest first, each value with the change from the previous time it was measured.
function History({ rows }: { rows: Measurement[] }) {
  const remove = useDeleteMeasurements()
  const prevOf = (i: number, k: MeasureKey) => rows.slice(0, i).reverse().find((r) => r[k] != null)?.[k] ?? null
  return (
    <div className="space-y-3">
      <Kicker>Storico</Kicker>
      <ul className="space-y-2">
        {rows
          .map((r, i) => ({ r, i }))
          .reverse()
          .map(({ r, i }) => (
            <li key={r.date} className="rounded-2xl bg-neutral-50 p-4">
              <div className="mb-2 flex items-baseline justify-between">
                <p className="font-semibold">{shortDate(r.date)}</p>
                <button type="button" className="text-xs text-red-600" disabled={remove.isPending} onClick={() => confirm('Eliminare queste misure?') && remove.mutate(r.date)}>
                  Elimina
                </button>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {KEYS.filter((k) => r[k] != null).map((k) => {
                  const prev = prevOf(i, k)
                  return (
                    <span key={k}>
                      <span className="text-neutral-500">{MEASURE_LABELS[k].label}</span> <b>{fmt(r[k]!)}</b>
                      {prev !== null && r[k] !== prev && <span className="ml-1 text-xs text-accent-700">{signed(r[k]! - prev)}</span>}
                    </span>
                  )
                })}
              </div>
            </li>
          ))}
      </ul>
    </div>
  )
}
