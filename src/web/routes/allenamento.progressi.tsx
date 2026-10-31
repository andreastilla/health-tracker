import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { WeekPicker, shortDate as fmt } from '@/web/components/WeekPicker'
import { addDays, mondayOf } from '@/shared/nutrition'
import { formatDay, todayISO } from '@/web/lib/diary'
import { useTrainingStats, useTrainingToday } from '@/web/lib/training'
import { Loading } from '@/web/components/ui'

export const Route = createFileRoute('/allenamento/progressi')({
  component: Progress,
})

// One week of training: sessions, volume per muscle, cardio, then all-time records.
function Progress() {
  const [monday, setMonday] = useState(() => mondayOf(todayISO()))
  const { data } = useTrainingStats(monday, addDays(monday, 6))
  const muscles = Object.entries(data?.setsPerMuscle ?? {}).sort((a, b) => b[1] - a[1])
  const max = Math.max(1, ...muscles.map(([, n]) => n))

  return (
    <section className="space-y-4">
      <h1>Statistiche</h1>
      <WeekPicker monday={monday} onChange={setMonday} />
      {!data ? (
        <Loading />
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-neutral-50 p-3">
              <p className="font-display text-4xl leading-none font-extrabold">{data.sessions}</p>
              <p className="text-xs text-neutral-500">sessioni</p>
            </div>
            <div className="rounded-2xl bg-neutral-50 p-3">
              <p className="font-display text-4xl leading-none font-extrabold">{data.km.toLocaleString('it-IT')}</p>
              <p className="text-xs text-neutral-500">km</p>
            </div>
            <div className="rounded-2xl bg-neutral-50 p-3">
              <p className="font-display text-4xl leading-none font-extrabold">
                {(data.tonnage / 1000).toLocaleString('it-IT', {
                  maximumFractionDigits: 1,
                })}
              </p>
              <p className="text-xs text-neutral-500">tonnellate sollevate</p>
            </div>
          </div>
          {muscles.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs text-neutral-500">Serie per gruppo muscolare</p>
              {muscles.map(([m, n]) => (
                <div key={m} className="flex items-center gap-2 text-sm">
                  <span className="w-24 shrink-0 capitalize text-neutral-600">{m}</span>
                  <span className="h-3 flex-1 rounded bg-neutral-50">
                    <span className="block h-full rounded bg-accent-600" style={{ width: `${(n / max) * 100}%` }} />
                  </span>
                  <span className="w-6 text-right tabular-nums">{n}</span>
                </div>
              ))}
            </div>
          )}
          {data.records.length > 0 && (
            <div>
              <p className="mb-1 text-xs text-neutral-500">Record (1RM stimato)</p>
              <ul className="divide-y divide-neutral-200 text-sm">
                {data.records.map((r) => (
                  <li key={r.exerciseId} className="flex justify-between gap-2 py-1.5">
                    <span className="truncate">{r.name}</span>
                    <span className="shrink-0 text-neutral-500">
                      {r.reps}×{r.loadKg} kg · <b className="text-neutral-800">{r.e1rm.toLocaleString('it-IT')}</b> · {fmt(r.date)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
      <RecentSessions />
    </section>
  )
}

// Last sessions, newest first (moved here from Oggi, which stays on one screen).
function RecentSessions() {
  const { data } = useTrainingToday(todayISO())
  const recent = data?.recent ?? []
  return (
    <div className="space-y-2">
      <h2 className="text-xs font-semibold tracking-wider text-neutral-500 uppercase">Ultime sessioni</h2>
      {recent.length === 0 ? (
        <p className="text-sm text-neutral-500">Ancora nessuna sessione.</p>
      ) : (
        <ul className="divide-y divide-neutral-200 rounded-2xl bg-neutral-50 px-4">
          {recent.map((s) => (
            <li key={s.id}>
              <Link to="/allenamento/sessione/$id" params={{ id: String(s.id) }} className="flex items-baseline justify-between gap-3 py-3 text-sm">
                <span className="min-w-0 truncate">
                  <b className="font-medium">{s.label}</b> <span className="text-neutral-500">· {formatDay(s.date)}</span>
                </span>
                <span className="shrink-0 text-neutral-500">
                  {s.finishedAt ? `${Math.round(s.durationMin ?? 0)}′${s.rpe ? ` · RPE ${s.rpe}` : ''}` : 'in corso'}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
