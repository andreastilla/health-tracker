import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { Button } from '@/web/components/ui'
import { formatDay, todayISO } from '@/web/lib/diary'
import { WEEKDAYS } from '@/web/lib/plans'
import { targetLabel, useStartSession, useTrainingToday, type ProgramDay } from '@/web/lib/training'

export const Route = createFileRoute('/allenamento/')({ component: TrainingHome })

function TrainingHome() {
  const date = todayISO()
  const { data, isLoading } = useTrainingToday(date)
  const navigate = useNavigate()
  const start = useStartSession()
  const begin = (programDayId: number | null) =>
    start.mutate(
      { date, programDayId },
      { onSuccess: (s) => navigate({ to: '/allenamento/sessione/$id', params: { id: String(s.id) } }) },
    )

  if (isLoading || !data) return <p className="text-sm text-neutral-500">Caricamento…</p>
  const { program, suggestedDayId, sessions, recent } = data
  const open = sessions.find((s) => !s.finishedAt)
  const suggested = program?.days.find((d) => d.id === suggestedDayId)
  const others = program?.days.filter((d) => d.id !== suggestedDayId) ?? []

  return (
    <section className="space-y-5">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Allenamento</h1>
        <Link to="/allenamento/schede" className="rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium">
          Schede
        </Link>
      </header>

      {open && (
        <Link
          to="/allenamento/sessione/$id"
          params={{ id: String(open.id) }}
          className="block rounded-lg bg-green-600 p-3 text-center font-medium text-white"
        >
          Riprendi: {open.label} →
        </Link>
      )}

      {!program ? (
        <div className="space-y-2 rounded-lg bg-neutral-50 p-3 text-sm text-neutral-600">
          <p>Nessuna scheda attiva.</p>
          <Link to="/allenamento/schede/$id" params={{ id: 'nuova' }} className="font-medium text-green-700">
            Crea una scheda →
          </Link>
        </div>
      ) : (
        <>
          <p className="text-sm text-neutral-500">
            Scheda <b className="text-neutral-800">{program.program.name}</b> · oggi {formatDay(date)}
          </p>
          {suggested && <DayCard day={suggested} highlight onStart={() => begin(suggested.id)} disabled={start.isPending} />}
          {others.length > 0 && (
            <details>
              <summary className="cursor-pointer py-1 text-sm text-neutral-500">Altri giorni ({others.length})</summary>
              <div className="space-y-2 pt-1">
                {others.map((d) => (
                  <DayCard key={d.id} day={d} onStart={() => begin(d.id)} disabled={start.isPending} />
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

function DayCard({ day, highlight, onStart, disabled }: { day: ProgramDay; highlight?: boolean; onStart: () => void; disabled?: boolean }) {
  return (
    <div className={highlight ? 'space-y-2 rounded-lg border border-green-200 bg-green-50 p-3' : 'space-y-2 rounded-lg bg-neutral-50 p-3'}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="font-semibold">{day.name}</p>
          {day.weekday && <p className="text-xs text-neutral-500">{WEEKDAYS[day.weekday - 1]}</p>}
        </div>
        <Button className="shrink-0 px-3 py-2" disabled={disabled} onClick={onStart}>
          Inizia
        </Button>
      </div>
      <ul className="space-y-0.5 text-sm">
        {day.exercises.map((e) => (
          <li key={e.id} className="flex justify-between gap-2">
            <span className="truncate">{e.exercise.name}</span>
            <span className="shrink-0 text-neutral-500">{targetLabel(e)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
