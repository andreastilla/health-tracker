import { Link, createFileRoute } from '@tanstack/react-router'
import { shortDate } from '@/web/components/WeekPicker'
import { Kicker } from '@/web/components/ui'
import { MEASURE_LABELS, signed, useMeasurements, type MeasureKey, type Measurement } from '@/web/lib/progress'

export const Route = createFileRoute('/progressi/misure/')({ component: Measures })

const KEYS = Object.keys(MEASURE_LABELS) as MeasureKey[]
const fmt = (n: number) => n.toLocaleString('it-IT', { maximumFractionDigits: 1 })

// Read-only history; adding or fixing values happens on the edit page.
function Measures() {
  const { data } = useMeasurements()
  return (
    <section className="space-y-6">
      <h1>Misure</h1>
      <Link to="/progressi/misure/modifica" className="block rounded-full bg-accent-600 py-4 text-center text-sm font-bold tracking-wide text-white uppercase">
        Aggiungi o correggi misure
      </Link>
      {data && data.length === 0 && (
        <p className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-600">
          Ancora nessuna misura. Vita, fianchi, braccio… mostrano i cambiamenti del fisico meglio della bilancia.
        </p>
      )}
      {data && data.length > 0 && <History rows={data} />}
    </section>
  )
}

// Newest first, each value with the change from the previous time it was measured.
function History({ rows }: { rows: Measurement[] }) {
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
              <p className="mb-2 font-semibold">{shortDate(r.date)}</p>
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
