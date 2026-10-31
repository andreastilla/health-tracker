import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Button, Segmented } from '@/web/components/ui'
import { LEVELS, LEVEL_LABELS, PLACE_LABELS, inLevel, type Level, type Place } from '@/shared/training'
import { formatDay, todayISO } from '@/web/lib/diary'
import { WEEKDAYS } from '@/web/lib/plans'
import { targetLabel, useStartSession, useTrainingToday, type ProgramDay } from '@/web/lib/training'

export const Route = createFileRoute('/allenamento/')({ component: TrainingHome })

function TrainingHome() {
  const date = todayISO()
  const { data, isLoading } = useTrainingToday(date)
  const navigate = useNavigate()
  const start = useStartSession()
  // Chosen once, used by every "Inizia": how long and where.
  const [level, setLevel] = useState<Level>(2)
  const [place, setPlace] = useState<Place | null>(null)
  const begin = (programDayId: number | null) =>
    start.mutate(
      { date, programDayId, level, place: place ?? (data?.places[0] as Place | undefined) ?? null },
      { onSuccess: (s) => navigate({ to: '/allenamento/sessione/$id', params: { id: String(s.id) } }) },
    )

  if (isLoading || !data) return <p className="text-sm text-neutral-500">Caricamento…</p>
  const { program, suggestedDayId, sessions, recent, places, estimates, levelMinutes } = data
  const where = place ?? (places[0] as Place | undefined) ?? null
  const open = sessions.find((s) => !s.finishedAt)
  const suggested = program?.days.find((d) => d.id === suggestedDayId)
  const others = program?.days.filter((d) => d.id !== suggestedDayId) ?? []

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-bold">Oggi</h1>

      {open && (
        <Link
          to="/allenamento/sessione/$id"
          params={{ id: String(open.id) }}
          className="block rounded-lg bg-accent-600 p-3 text-center font-medium text-white"
        >
          Riprendi: {open.label} →
        </Link>
      )}

      {!program ? (
        <div className="space-y-2 rounded-lg bg-neutral-50 p-3 text-sm text-neutral-600">
          <p>Nessuna scheda attiva.</p>
          <Link to="/allenamento/schede/$id" params={{ id: 'nuova' }} className="font-medium text-accent-700">
            Crea una scheda →
          </Link>
        </div>
      ) : (
        <>
          <p className="text-sm text-neutral-500">
            Scheda <b className="text-neutral-800">{program.program.name}</b> · oggi {formatDay(date)}
          </p>
          <div className="space-y-2 rounded-lg bg-neutral-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400">Quanto tempo hai?</p>
            <Segmented
              value={String(level)}
              options={LEVELS.map((l) => ({ value: String(l.value), label: `${l.label} ~${levelMinutes[l.value]}'` }))}
              onChange={(v) => setLevel(Number(v) as Level)}
            />
            {places.length > 1 && (
              <>
                <p className="pt-1 text-xs font-semibold uppercase tracking-wide text-neutral-400">Dove ti alleni oggi?</p>
                <Segmented
                  value={where ?? ''}
                  options={(places as Place[]).map((p) => ({ value: p, label: PLACE_LABELS[p] }))}
                  onChange={(v) => setPlace(v as Place)}
                />
              </>
            )}
          </div>
          {suggested && (
            <DayCard day={suggested} level={level} minutes={estimates[suggested.id]?.[level]} highlight onStart={() => begin(suggested.id)} disabled={start.isPending} />
          )}
          {others.length > 0 && (
            <details>
              <summary className="cursor-pointer py-1 text-sm text-neutral-500">Altri giorni ({others.length})</summary>
              <div className="space-y-2 pt-1">
                {others.map((d) => (
                  <DayCard key={d.id} day={d} level={level} minutes={estimates[d.id]?.[level]} onStart={() => begin(d.id)} disabled={start.isPending} />
                ))}
              </div>
            </details>
          )}
        </>
      )}

      <Button variant="secondary" className="w-full" disabled={start.isPending} onClick={() => begin(null)}>
        Sessione libera
      </Button>
      {start.error && <p className="text-sm text-red-600">{start.error.message}</p>}

      <div>
        <h2 className="mb-1 text-xs font-semibold uppercase tracking-wide text-neutral-400">Ultime sessioni</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-neutral-500">Ancora nessuna sessione.</p>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {recent.map((s) => (
              <li key={s.id}>
                <Link to="/allenamento/sessione/$id" params={{ id: String(s.id) }} className="flex items-baseline justify-between py-2.5 text-sm">
                  <span>
                    <b className="font-medium">{s.label}</b> <span className="text-neutral-400">· {formatDay(s.date)}</span>
                  </span>
                  <span className="text-neutral-500">
                    {s.finishedAt ? `${Math.round(s.durationMin ?? 0)} min${s.rpe ? ` · RPE ${s.rpe}` : ''}` : 'in corso'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function DayCard({
  day,
  level,
  minutes,
  highlight,
  onStart,
  disabled,
}: {
  day: ProgramDay
  level: Level
  minutes?: number
  highlight?: boolean
  onStart: () => void
  disabled?: boolean
}) {
  const rows = day.exercises.filter((e) => inLevel(e, level))
  return (
    <div className={highlight ? 'space-y-2 rounded-lg border border-accent-200 bg-accent-50 p-3' : 'space-y-2 rounded-lg bg-neutral-50 p-3'}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="font-semibold">{day.name}</p>
          <p className="text-xs text-neutral-500">
            {[day.weekday && WEEKDAYS[day.weekday - 1], `${LEVEL_LABELS[level]}${minutes ? ` · ~${minutes}'` : ''}`].filter(Boolean).join(' · ')}
          </p>
        </div>
        <Button className="shrink-0 px-3 py-2" disabled={disabled || !rows.length} onClick={onStart}>
          Inizia
        </Button>
      </div>
      <ul className="space-y-0.5 text-sm">
        {rows.map((e) => (
          <li key={e.id} className="flex justify-between gap-2">
            <span className="truncate">{e.exercise.name}</span>
            <span className="shrink-0 text-neutral-500">{targetLabel(e)}</span>
          </li>
        ))}
        {!rows.length && <li className="text-neutral-500">Nessun esercizio in questa versione.</li>}
      </ul>
    </div>
  )
}
