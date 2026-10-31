import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useState, type FormEvent } from 'react'
import { ExercisePicker } from '@/web/components/ExercisePicker'
import { Button, Field, Input, TextArea } from '@/web/components/ui'
import { KIND_LABELS, LEVEL_LABELS, PLACE_LABELS, pace, type Level } from '@/shared/training'
import { formatDay } from '@/web/lib/diary'
import { parseDecimal } from '@/web/lib/num'
import {
  targetLabel,
  useAddSet,
  useDeleteSession,
  useDeleteSet,
  useFinishSession,
  useSession,
  useSwap,
  type Exercise,
  type SessionItem,
  type SessionView,
} from '@/web/lib/training'

export const Route = createFileRoute('/allenamento/sessione/$id')({ component: SessionPage })

function SessionPage() {
  const id = Number(Route.useParams().id)
  const { data, isLoading, error } = useSession(id)
  const [rest, setRest] = useState<{ until: number; total: number } | null>(null)
  // Exercises added during this visit that have no sets yet.
  const [extra, setExtra] = useState<Exercise[]>([])

  if (isLoading) return <p className="text-sm text-neutral-500">Caricamento…</p>
  if (error || !data) return <p className="text-sm text-red-600">Sessione non trovata.</p>

  const { session, items } = data
  const shownIds = new Set(items.map((i) => i.exercise.id))
  const pending: SessionItem[] = extra
    .filter((e) => !shownIds.has(e.id))
    .map((exercise) => ({ exercise, target: null, original: null, missing: false, alternatives: [], last: null, suggestion: null, sets: [] }))
  const finished = !!session.finishedAt

  return (
    <section className="space-y-4">
      <Link to="/allenamento" className="text-sm text-neutral-500">
        ← Allenamento
      </Link>
      <header>
        <h1>{session.label}</h1>
        <p className="text-sm text-neutral-500">
          <span className="capitalize">{formatDay(session.date)}</span> · {LEVEL_LABELS[session.level as Level]}
          {session.place ? ` · ${PLACE_LABELS[session.place]}` : ''}
        </p>
      </header>

      {rest && <RestTimer key={rest.until} until={rest.until} total={rest.total} onDone={() => setRest(null)} />}

      {[...items, ...pending].map((item) => (
        <ExerciseBlock
          key={`${item.target?.id ?? 'extra'}-${item.exercise.id}`}
          sessionId={id}
          item={item}
          cardio={data.cardio}
          readOnly={finished}
          onLogged={(sec) => setRest({ until: Date.now() + sec * 1000, total: sec })}
        />
      ))}

      {!finished && <ExercisePicker placeholder="Aggiungi un esercizio fuori scheda" onPick={(e) => setExtra((x) => [...x, e])} />}

      <Finish view={data} />
    </section>
  )
}

function RestTimer({ until, total, onDone }: { until: number; total: number; onDone: () => void }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [])
  const left = Math.max(0, Math.ceil((until - now) / 1000))
  useEffect(() => {
    if (left > 0) return
    navigator.vibrate?.([200, 100, 200])
    const t = setTimeout(onDone, 1500)
    return () => clearTimeout(t)
  }, [left, onDone])

  return (
    <div className="sticky top-20 z-10 flex items-center gap-3 rounded-2xl bg-accent-600 px-4 py-3 text-white shadow-lg">
      <span className="text-xs font-bold tracking-wider uppercase">{left > 0 ? 'Recupero' : 'Vai!'}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/20">
        <div className="h-full bg-black" style={{ width: `${(left / total) * 100}%` }} />
      </div>
      <span className="w-16 text-right font-display text-3xl leading-none font-extrabold tabular-nums">
        {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
      </span>
      <button type="button" className="text-xs font-bold uppercase" onClick={onDone}>
        Salta
      </button>
    </div>
  )
}

function ExerciseBlock({
  sessionId,
  item,
  cardio,
  readOnly,
  onLogged,
}: {
  sessionId: number
  item: SessionItem
  cardio: SessionView['cardio']
  readOnly: boolean
  onLogged: (restSec: number) => void
}) {
  const { exercise, target, last, suggestion, sets, original, missing, alternatives } = item
  const add = useAddSet(sessionId)
  const swap = useSwap(sessionId)
  const [choosing, setChoosing] = useState(false)
  const change = (exerciseId: number | null) =>
    target && swap.mutate({ plannedExerciseId: target.exerciseId, exerciseId }, { onSuccess: () => setChoosing(false) })
  const remove = useDeleteSet()
  const isCardio = exercise.kind === 'cardio'
  const prev = sets.at(-1)
  // Prefill: the previous set of today, else the suggestion, else the target.
  const [reps, setReps] = useState(String(prev?.reps ?? suggestion?.reps ?? target?.repsMax ?? ''))
  const [load, setLoad] = useState(String(prev?.loadKg ?? suggestion?.loadKg ?? target?.targetLoadKg ?? ''))
  const [minutes, setMinutes] = useState(String(target?.durationMin ?? ''))
  const [km, setKm] = useState(String(target?.distanceKm ?? ''))
  const [hr, setHr] = useState('')
  const done = target?.sets ? sets.length >= target.sets : false

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const json = isCardio
      ? { exerciseId: exercise.id, durationMin: parseDecimal(minutes), distanceKm: parseDecimal(km), avgHr: parseDecimal(hr) }
      : { exerciseId: exercise.id, reps: parseDecimal(reps), loadKg: parseDecimal(load) }
    add.mutate(json as Parameters<typeof add.mutate>[0], { onSuccess: () => !isCardio && onLogged(target?.restSec ?? 90) })
  }

  return (
    <div className={done ? 'space-y-2 rounded-2xl bg-neutral-50 p-4 ring-1 ring-accent-600' : 'space-y-2 rounded-2xl bg-neutral-50 p-4'}>
      <div>
        <p className="font-semibold">
          {exercise.name} <span className="text-xs font-normal text-neutral-400">· {KIND_LABELS[exercise.kind]}</span>
        </p>
        {original && <p className="text-xs text-accent-700">Al posto di {original.name}</p>}
        {missing && <p className="text-xs text-amber-700">Qui manca l'attrezzatura e non c'è un'alternativa: fallo se puoi o saltalo.</p>}
        {target && <p className="text-sm text-neutral-600">{targetLabel({ ...target, exercise })}</p>}
        {target?.notes && <p className="text-xs text-neutral-500">{target.notes}</p>}
        {last && (
          <p className="text-xs text-neutral-500">
            Ultima volta ({formatDay(last.date)}):{' '}
            {isCardio
              ? last.sets.map((s) => [s.distanceKm && `${s.distanceKm} km`, s.durationMin && `${s.durationMin} min`].filter(Boolean).join(' in ')).join(', ')
              : last.sets.map((s) => `${s.reps ?? '?'}${s.loadKg ? `×${s.loadKg}` : ''}`).join(' · ')}
          </p>
        )}
        {suggestion && !readOnly && <p className="text-xs text-accent-700">{suggestion.note}</p>}
        {isCardio && !readOnly && cardio.lastWeekKm > 0 && (
          <p className="text-xs text-neutral-500">
            Ultimi 7 giorni {cardio.lastWeekKm} km: questa settimana resta sotto {cardio.weekCapKm} km (+10%).
          </p>
        )}
      </div>

      {!readOnly && target && alternatives.length > 0 && (
        <div className="text-sm">
          <button type="button" className="font-medium text-accent-700" onClick={() => setChoosing((v) => !v)}>
            {choosing ? 'Chiudi' : `Cambia esercizio (${alternatives.length})`}
          </button>
          {choosing && (
            <ul className="mt-1 divide-y divide-neutral-200 rounded-xl bg-neutral-100">
              {alternatives.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    className="w-full px-3 py-2 text-left"
                    disabled={swap.isPending}
                    onClick={() => change(a.id === target.exerciseId ? null : a.id)}
                  >
                    {a.name}
                    {a.id === target.exerciseId && <span className="text-xs text-neutral-400"> · come da scheda</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {sets.length > 0 && (
        <ol className="space-y-1 text-sm">
          {sets.map((s, i) => (
            <li key={s.id} className="flex items-center justify-between rounded-xl bg-neutral-100 px-3 py-2">
              <span>
                <span className="mr-2 text-neutral-400">{i + 1}</span>
                {isCardio
                  ? [s.durationMin && `${s.durationMin} min`, s.distanceKm && `${s.distanceKm} km`, s.distanceKm && s.durationMin && pace(s.distanceKm, s.durationMin), s.avgHr && `${s.avgHr} bpm`]
                      .filter(Boolean)
                      .join(' · ')
                  : `${s.reps ?? '?'} rip.${s.loadKg ? ` × ${s.loadKg} kg` : ''}`}
              </span>
              {!readOnly && (
                <button type="button" className="text-red-600" disabled={remove.isPending} onClick={() => remove.mutate(s.id)}>
                  ✕
                </button>
              )}
            </li>
          ))}
        </ol>
      )}

      {!readOnly && (
        <form onSubmit={submit} className="flex items-end gap-2">
          {isCardio ? (
            <>
              <Field label="min">
                <Input inputMode="decimal" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
              </Field>
              <Field label="km">
                <Input inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} />
              </Field>
              <Field label="FC">
                <Input inputMode="numeric" value={hr} onChange={(e) => setHr(e.target.value)} />
              </Field>
            </>
          ) : (
            <>
              <Field label="Ripetizioni">
                <Input inputMode="numeric" value={reps} onChange={(e) => setReps(e.target.value)} />
              </Field>
              <Field label={exercise.kind === 'pesi' ? 'kg' : 'kg extra'}>
                <Input inputMode="decimal" value={load} onChange={(e) => setLoad(e.target.value)} />
              </Field>
            </>
          )}
          <Button type="submit" className="shrink-0" disabled={add.isPending}>
            {isCardio ? 'Salva' : `Serie ${sets.length + 1}`}
          </Button>
        </form>
      )}
      {add.error && <p className="text-sm text-red-600">{add.error.message}</p>}
    </div>
  )
}

function Finish({ view }: { view: SessionView }) {
  const { session } = view
  const navigate = useNavigate()
  const finish = useFinishSession(session.id)
  const remove = useDeleteSession()
  // Empty duration = time since the session started, measured when finishing.
  const elapsed = () => Math.min(180, Math.max(1, Math.round((Date.now() - new Date(session.createdAt).getTime()) / 60000)))
  const [minutes, setMinutes] = useState(session.durationMin ? String(session.durationMin) : '')
  const [rpe, setRpe] = useState(session.rpe ? String(session.rpe) : '')
  const [notes, setNotes] = useState(session.notes ?? '')
  const [editing, setEditing] = useState(!session.finishedAt)

  if (!editing) {
    return (
      <div className="space-y-2 rounded-2xl bg-neutral-50 p-4 text-sm">
        <p>
          Completata: <b>{Math.round(session.durationMin ?? 0)} min</b>
          {session.rpe ? ` · fatica ${session.rpe}/10` : ''}
          {session.kcalEst ? ` · ~${Math.round(session.kcalEst)} kcal stimate` : ''}
        </p>
        {session.notes && <p className="text-neutral-600">{session.notes}</p>}
        <button type="button" className="text-accent-700" onClick={() => setEditing(true)}>
          Modifica
        </button>
      </div>
    )
  }

  return (
    <form
      className="space-y-3 rounded-2xl bg-neutral-50 p-4"
      onSubmit={(e) => {
        e.preventDefault()
        const durationMin = parseDecimal(minutes) ?? elapsed()
        finish.mutate({ durationMin, rpe: parseDecimal(rpe), notes: notes || null }, { onSuccess: () => setEditing(false) })
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Durata" hint="min">
          <Input inputMode="numeric" placeholder="automatica" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
        </Field>
        <Field label="Fatica" hint="1–10">
          <Input inputMode="numeric" value={rpe} onChange={(e) => setRpe(e.target.value)} />
        </Field>
      </div>
      <Field label="Note">
        <TextArea value={notes} placeholder="es. spalla ok, ultima serie dura" onChange={(e) => setNotes(e.target.value)} />
      </Field>
      {finish.error && <p className="text-sm text-red-600">{finish.error.message}</p>}
      <Button type="submit" className="w-full" disabled={finish.isPending}>
        Termina sessione
      </Button>
      <button
        type="button"
        className="w-full text-sm text-red-600"
        disabled={remove.isPending}
        onClick={() => confirm('Eliminare questa sessione?') && remove.mutate(session.id, { onSuccess: () => navigate({ to: '/allenamento' }) })}
      >
        Elimina sessione
      </button>
    </form>
  )
}
