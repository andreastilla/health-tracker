import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Button, Segmented } from '@/web/components/ui'
import { LEVELS, LEVEL_LABELS, PLACE_LABELS, inLevel, type Level, type Place } from '@/shared/training'
import { formatDay, todayISO } from '@/web/lib/diary'
import { WEEKDAYS } from '@/web/lib/plans'
import { targetLabel, usePlaceResolver, useStartSession, useTrainingToday, type ProgramDay } from '@/web/lib/training'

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
      <h1>Oggi</h1>

      {open && (
        <Link
          to="/allenamento/sessione/$id"
          params={{ id: String(open.id) }}
          className="block rounded-full bg-accent-600 py-4 text-center text-sm font-bold tracking-wide text-white uppercase"
        >
          Riprendi: {open.label} →
        </Link>
      )}

      {!program ? (
        <div className="space-y-2 rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-600">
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
          <div className="space-y-2 rounded-2xl bg-neutral-50 p-4">
            <p className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">Quanto tempo hai?</p>
            <Segmented
              value={String(level)}
              options={LEVELS.map((l) => ({ value: String(l.value), label: `${l.label} ~${levelMinutes[l.value]}'` }))}
              onChange={(v) => setLevel(Number(v) as Level)}
            />
            {places.length > 1 && (
              <>
                <p className="pt-1 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">Dove ti alleni oggi?</p>
                <Segmented
                  value={where ?? ''}
                  options={(places as Place[]).map((p) => ({ value: p, label: PLACE_LABELS[p] }))}
                  onChange={(v) => setPlace(v as Place)}
                />
              </>
            )}
          </div>
          {suggested && (
            <DayCard day={suggested} level={level} place={where} minutes={estimates[suggested.id]?.[level]} highlight onStart={() => begin(suggested.id)} disabled={start.isPending} />
          )}
          {others.length > 0 && (
            <details>
              <summary className="cursor-pointer py-1 text-sm text-neutral-500">Altri giorni ({others.length})</summary>
              <div className="space-y-2 pt-1">
                {others.map((d) => (
                  <DayCard key={d.id} day={d} level={level} place={where} minutes={estimates[d.id]?.[level]} onStart={() => begin(d.id)} disabled={start.isPending} />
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
        <h2 className="mb-1 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">Ultime sessioni</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-neutral-500">Ancora nessuna sessione.</p>
        ) : (
          <ul className="divide-y divide-neutral-200">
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
  place,
  minutes,
  highlight,
  onStart,
  disabled,
}: {
  day: ProgramDay
  level: Level
  place: Place | null
  minutes?: number
  highlight?: boolean
  onStart: () => void
  disabled?: boolean
}) {
  const rows = day.exercises.filter((e) => inLevel(e, level))
  const resolved = usePlaceResolver(place)(rows.map((e) => ({ exerciseId: e.exerciseId, name: e.exercise.name })))
  const meta = [day.weekday && WEEKDAYS[day.weekday - 1], `${LEVEL_LABELS[level]}${minutes ? ` · ~${minutes}'` : ''}`].filter(Boolean).join(' · ')
  return (
    <div className={highlight ? 'space-y-4 rounded-3xl bg-neutral-50 p-5 ring-1 ring-accent-200' : 'space-y-3 rounded-2xl bg-neutral-50 p-4'}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {highlight && <p className="text-[11px] font-bold tracking-wider text-accent-600 uppercase">Allenamento di oggi</p>}
          <p className={highlight ? 'font-display text-4xl leading-none font-extrabold uppercase' : 'font-display text-2xl leading-none font-extrabold uppercase'}>{day.name}</p>
          <p className="mt-1 text-xs font-semibold tracking-wider text-neutral-500 uppercase">{meta}</p>
        </div>
        {!highlight && (
          <Button className="shrink-0 px-4 py-2" disabled={disabled || !rows.length} onClick={onStart}>
            Inizia
          </Button>
        )}
      </div>
      <ul className="space-y-1.5 text-sm">
        {/* What you will actually do at the chosen place (same swap rule as the session). */}
        {rows.map((e, i) => {
          const here = resolved[i]!
          return (
            <li key={e.id} className={here.missing ? 'flex justify-between gap-2 opacity-50' : 'flex justify-between gap-2'}>
              <span className="min-w-0">
                <span className={here.missing ? 'block truncate line-through' : 'block truncate'}>{here.name}</span>
                {here.insteadOf && <span className="block truncate text-xs text-accent-700">al posto di {here.insteadOf}</span>}
                {here.missing && <span className="block truncate text-xs text-amber-600">da saltare: manca l’attrezzatura</span>}
              </span>
              <span className="shrink-0 text-neutral-500">{targetLabel(e)}</span>
            </li>
          )
        })}
        {!rows.length && <li className="text-neutral-500">Nessun esercizio in questa versione.</li>}
      </ul>
      {highlight && (
        <Button className="w-full py-4 text-base" disabled={disabled || !rows.length} onClick={onStart}>
          Inizia
        </Button>
      )}
    </div>
  )
}
