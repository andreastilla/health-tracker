import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { WeekPicker, shortDate as fmt } from '@/web/components/WeekPicker'
import { addDays, mondayOf } from '@/shared/nutrition'
import { onTarget } from '@/shared/stats'
import { todayISO } from '@/web/lib/diary'
import { useHistory } from '@/web/lib/history'
import { WEEKDAYS } from '@/web/lib/plans'

export const Route = createFileRoute('/storico')({ component: History })

function History() {
  return (
    <section className="space-y-6">
      <h1>Storico</h1>
      <Week />
    </section>
  )
}

// One week of kcal vs target: a bar per day with the target as a tick.
function Week() {
  const [monday, setMonday] = useState(() => mondayOf(todayISO()))
  const sunday = addDays(monday, 6)
  const { data } = useHistory(monday, sunday)
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const byDate = new Map((data ?? []).map((d) => [d.date, d]))
  // Today is still in progress: it does not count towards adherence yet.
  const logged = (data ?? []).filter((d) => d.kcalTarget && d.date < todayISO())
  const hits = logged.filter((d) => onTarget(d.kcal, d.kcalTarget!)).length
  const avg = data?.length ? Math.round(data.reduce((s, d) => s + d.kcal, 0) / data.length) : null
  const scale = Math.max(1, ...days.map((d) => Math.max(byDate.get(d)?.kcal ?? 0, byDate.get(d)?.kcalTarget ?? 0))) * 1.05

  return (
    <div className="space-y-3">
      <WeekPicker monday={monday} onChange={setMonday} />

      <div className="grid grid-cols-2 gap-3 text-center">
        <div className="rounded-2xl bg-neutral-50 p-3">
          <p className="font-display text-4xl leading-none font-extrabold">{avg ?? '—'}</p>
          <p className="text-xs text-neutral-500">kcal medie / giorno</p>
        </div>
        <div className="rounded-2xl bg-neutral-50 p-3">
          <p className="font-display text-4xl leading-none font-extrabold">{logged.length ? `${hits}/${logged.length}` : '—'}</p>
          <p className="text-xs text-neutral-500">giorni in target (±10%)</p>
        </div>
      </div>

      <ul className="space-y-1.5">
        {days.map((date, i) => {
          const d = byDate.get(date)
          const ok = d?.kcalTarget && date < todayISO() ? onTarget(d.kcal, d.kcalTarget) : null
          return (
            <li key={date}>
              <Link
                to="/alimentazione"
                search={date === todayISO() ? {} : { d: date }}
                className="flex items-center gap-2 text-sm"
                title={d ? `${Math.round(d.kcal)} kcal${d.kcalTarget ? ` su ${Math.round(d.kcalTarget)}` : ''}` : 'Niente registrato'}
              >
                <span className="w-8 shrink-0 text-neutral-500">{WEEKDAYS[i]!.slice(0, 3)}</span>
                <span className="relative h-5 flex-1 rounded bg-neutral-50">
                  {d && (
                    <span
                      className={`absolute inset-y-0 left-0 rounded ${ok === false ? 'bg-amber-400' : 'bg-accent-600'}`}
                      style={{ width: `${(d.kcal / scale) * 100}%` }}
                    />
                  )}
                  {d?.kcalTarget && (
                    <span className="absolute -inset-y-0.5 w-0.5 bg-neutral-800" style={{ left: `${(d.kcalTarget / scale) * 100}%` }} />
                  )}
                </span>
                <span className="w-20 shrink-0 text-right tabular-nums">
                  {d ? (
                    <>
                      {Math.round(d.kcal)}
                      {d.kcalTarget && <span className="text-neutral-400">/{Math.round(d.kcalTarget)}</span>}
                    </>
                  ) : (
                    <span className="text-neutral-300">—</span>
                  )}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      <p className="text-xs text-neutral-400">La tacca scura è il target del giorno. In ambra i giorni chiusi fuori del ±10%.</p>
    </div>
  )
}
