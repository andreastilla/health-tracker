import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ExercisePicker } from '@/web/components/ExercisePicker'
import { Sheet } from '@/web/components/Sheet'
import { Button, Loading, Metric, TextArea } from '@/web/components/ui'
import { DEFAULT_HOLD_SEC, KIND_LABELS, pace } from '@/shared/training'
import { formatDay } from '@/web/lib/diary'
import { parseDecimal } from '@/web/lib/num'
import { go as goSound, isMuted, setMuted, tick, unlockAudio } from '@/web/lib/sound'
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

/*
  The live session, full screen and story-like: one card per exercise, one thing to do at a time.
  Each card says which set you're on out of how many, logs a set with one big button and then
  runs the rest timer in place. Once the planned sets are done the card says so ("basta così")
  and moves you on; extra sets stay possible but are never the default. A last card closes it.
*/

type Rest = { key: string; until: number; total: number }

// Planned sets reached (cardio: one entry logged). Off-plan strength work has no "done".
const isDone = (item: SessionItem) => (item.target?.sets ? item.sets.length >= item.target.sets : item.exercise.kind === 'cardio' && item.sets.length > 0)
const itemKey = (item: SessionItem) => `${item.target?.id ?? 'extra'}-${item.exercise.id}`

function SessionPage() {
  const id = Number(Route.useParams().id)
  const { data, isLoading, error } = useSession(id)
  useFullScreen()

  if (isLoading)
    return (
      <div className="flex h-dvh bg-white">
        <Loading />
      </div>
    )
  if (error || !data) return <Shell back>Sessione non trovata.</Shell>
  return <Story view={data} />
}

function Shell({ back, children }: { back?: boolean; children: ReactNode }) {
  return (
    <div className="flex h-dvh items-center justify-center gap-2 bg-white text-sm text-neutral-500">
      {children}
      {back && (
        <Link to="/allenamento" className="text-accent-700">
          Torna a Oggi
        </Link>
      )}
    </div>
  )
}

// The page under the story never scrolls; keep the screen awake while training.
function useFullScreen() {
  useEffect(() => {
    const html = document.documentElement
    const previous = html.style.overflow
    html.style.overflow = 'hidden'
    let lock: { release: () => Promise<void> } | null = null
    const wake = (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock
    wake
      ?.request('screen')
      .then((l) => (lock = l))
      .catch(() => {})
    return () => {
      html.style.overflow = previous
      lock?.release().catch(() => {})
    }
  }, [])
}

function Story({ view }: { view: SessionView }) {
  const { session, items } = view
  const finished = !!session.finishedAt
  // Exercises added during this visit that have no sets yet.
  const [extra, setExtra] = useState<Exercise[]>([])
  const [rest, setRest] = useState<Rest | null>(null)
  const [adding, setAdding] = useState(false)
  const shown = new Set(items.map((i) => i.exercise.id))
  const cards: SessionItem[] = [
    ...items,
    ...extra
      .filter((e) => !shown.has(e.id))
      .map((exercise) => ({ exercise, target: null, original: null, missing: false, alternatives: [], last: null, suggestion: null, sets: [] })),
  ]
  const last = cards.length // index of the closing card

  const track = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const go = (i: number, behavior: ScrollBehavior = 'smooth') => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior })

  // Open on the first exercise still to do (or the closing card when everything is done).
  useLayoutEffect(() => {
    const first = finished ? last : cards.findIndex((c) => !isDone(c) && !c.missing)
    const start = first < 0 ? last : first
    setActive(start)
    go(start, 'instant')
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // A freshly added off-plan exercise: jump to its card once it's rendered.
  const [jumpTo, setJumpTo] = useState<number | null>(null)
  useEffect(() => {
    if (jumpTo === null) return
    go(jumpTo)
    setJumpTo(null)
  }, [jumpTo])

  return (
    // Any tap unlocks audio, so the timers can beep later (browsers need a gesture first).
    <div data-story onPointerDown={unlockAudio} className="mx-auto flex h-dvh max-w-xl flex-col bg-white pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <header className="space-y-3 px-4 pb-3">
        <div className="flex items-center gap-3">
          <Link to="/allenamento" aria-label="Chiudi" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-lg leading-none">
            ✕
          </Link>
          <p className="min-w-0 flex-1 truncate text-xs font-bold tracking-wider uppercase">{session.label}</p>
          {finished ? (
            <span className="text-xs font-semibold text-neutral-500 capitalize">{formatDay(session.date)}</span>
          ) : (
            <Clock since={session.createdAt} />
          )}
          {!finished && <SoundToggle />}
        </div>
        {/* One segment per exercise, filled by the sets done; the last one is the finish. */}
        <div className="flex gap-1">
          {cards.map((c, i) => (
            <button key={itemKey(c)} type="button" aria-label={c.exercise.name} className="flex-1 py-1" onClick={() => go(i)}>
              <span className={i === active ? 'block h-1.5 overflow-hidden rounded-full bg-neutral-300' : 'block h-1 overflow-hidden rounded-full bg-neutral-200'}>
                <span
                  className={c.missing ? 'block h-full bg-neutral-400' : 'block h-full bg-accent-600'}
                  style={{ width: `${c.missing ? 100 : Math.min(1, c.sets.length / (c.target?.sets || (isDone(c) ? 1 : Infinity))) * 100}%` }}
                />
              </span>
            </button>
          ))}
          <button type="button" aria-label="Fine" className="w-5 py-1" onClick={() => go(last)}>
            <span className={last === active ? 'block h-1.5 rounded-full bg-neutral-300' : 'block h-1 rounded-full bg-neutral-200'}>
              <span className={finished ? 'block h-full rounded-full bg-accent-600' : 'hidden'} />
            </span>
          </button>
        </div>
      </header>

      <div
        ref={track}
        onScroll={(e) => setActive(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}
        className="no-scrollbar flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
      >
        {cards.map((item, i) => (
          <div key={itemKey(item)} className="h-full w-full shrink-0 snap-center snap-always px-4">
            <ExerciseCard
              sessionId={session.id}
              item={item}
              index={i}
              count={cards.length}
              cardio={view.cardio}
              readOnly={finished}
              rest={rest?.key === itemKey(item) ? rest : null}
              onRest={(sec) => setRest({ key: itemKey(item), until: Date.now() + sec * 1000, total: sec })}
              onRestEnd={() => setRest(null)}
              onNext={() => go(i + 1)}
            />
          </div>
        ))}
        <div className="h-full w-full shrink-0 snap-center snap-always px-4">
          <FinishCard view={view} cards={cards} onAdd={() => setAdding(true)} />
        </div>
      </div>

      {adding && (
        <Sheet title="Fuori scheda" onClose={() => setAdding(false)}>
          <ExercisePicker
            placeholder="Cerca un esercizio"
            onPick={(e) => {
              setAdding(false)
              const at = cards.findIndex((c) => c.exercise.id === e.id)
              if (at < 0) setExtra((x) => [...x, e])
              setJumpTo(at < 0 ? cards.length : at)
            }}
          />
        </Sheet>
      )}
    </div>
  )
}

function SoundToggle() {
  const [muted, setState] = useState(isMuted)
  return (
    <button
      type="button"
      aria-label={muted ? 'Attiva i suoni' : 'Disattiva i suoni'}
      className={muted ? 'flex size-9 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-500' : 'flex size-9 shrink-0 items-center justify-center rounded-full bg-neutral-100'}
      onClick={() => {
        setMuted(!muted)
        setState(!muted)
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M11 5 6 9H2v6h4l5 4z" />
        {muted ? <path d="m22 9-6 6M16 9l6 6" /> : <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />}
      </svg>
    </button>
  )
}

function Clock({ since }: { since: string }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const sec = Math.max(0, Math.floor((now - new Date(since).getTime()) / 1000))
  const h = Math.floor(sec / 3600)
  const mm = String(Math.floor((sec % 3600) / 60)).padStart(h ? 2 : 1, '0')
  return (
    <span className="font-display text-xl leading-none font-extrabold tabular-nums">
      {h ? `${h}:` : ''}
      {mm}:{String(sec % 60).padStart(2, '0')}
    </span>
  )
}

function Card({ children }: { children: ReactNode }) {
  return <div className="no-scrollbar flex h-full flex-col gap-3 overflow-y-auto rounded-3xl bg-neutral-50 p-5">{children}</div>
}

function ExerciseCard({
  sessionId,
  item,
  index,
  count,
  cardio,
  readOnly,
  rest,
  onRest,
  onRestEnd,
  onNext,
}: {
  sessionId: number
  item: SessionItem
  index: number
  count: number
  cardio: SessionView['cardio']
  readOnly: boolean
  rest: Rest | null
  onRest: (sec: number) => void
  onRestEnd: () => void
  onNext: () => void
}) {
  const { exercise, target, last, suggestion, sets, original, missing, alternatives } = item
  const add = useAddSet(sessionId)
  const remove = useDeleteSet()
  const [swapping, setSwapping] = useState(false)
  // After the planned sets the card rests on "basta così"; this reopens the inputs for one more.
  const [more, setMore] = useState(false)
  const isCardio = exercise.kind === 'cardio'
  const planned = target?.sets ?? null
  const done = isDone(item)
  const prev = sets.at(-1)
  // Prefill: today's previous set, else the progression suggestion, else the target.
  // Held positions: `reps` is the seconds to hold, from the suggestion (not from the last hold).
  const timed = exercise.timed && !isCardio
  const [reps, setReps] = useState(
    String(timed ? (suggestion?.reps ?? target?.repsMax ?? DEFAULT_HOLD_SEC) : (prev?.reps ?? suggestion?.reps ?? target?.repsMax ?? target?.repsMin ?? '')),
  )
  const [load, setLoad] = useState(String(prev?.loadKg ?? suggestion?.loadKg ?? target?.targetLoadKg ?? ''))
  const [minutes, setMinutes] = useState(String(target?.durationMin ?? ''))
  const [km, setKm] = useState(String(target?.distanceKm ?? ''))
  const [hr, setHr] = useState('')

  const log = (heldSec?: number) => {
    const json = isCardio
      ? { exerciseId: exercise.id, durationMin: parseDecimal(minutes), distanceKm: parseDecimal(km), avgHr: parseDecimal(hr) }
      : timed
        ? { exerciseId: exercise.id, reps: heldSec ?? null, loadKg: null }
        : { exerciseId: exercise.id, reps: parseDecimal(reps), loadKg: parseDecimal(load) }
    add.mutate(json as Parameters<typeof add.mutate>[0], {
      onSuccess: () => {
        setMore(false)
        const nowDone = planned ? sets.length + 1 >= planned : isCardio
        // Rest only between sets: after the last planned one the card says "basta così" instead.
        if (!isCardio && !nowDone) onRest(target?.restSec ?? 90)
      },
    })
  }

  const n = sets.length + 1
  const setLabel = isCardio ? 'Salva' : planned && n <= planned ? `Serie ${n} di ${planned} fatta` : `Serie ${n} fatta`
  const showInputs = !readOnly && !rest && (!done || more)

  return (
    <Card>
      <div>
        <p className="text-[11px] font-bold tracking-wider text-accent-600 uppercase">
          Esercizio {index + 1}/{count} · {KIND_LABELS[exercise.kind]}
        </p>
        <p className="mt-1 font-display text-4xl leading-[0.95] font-extrabold uppercase">{exercise.name}</p>
        {(original || (!readOnly && target && alternatives.length > 0)) && (
          <p className="mt-1 flex items-center gap-2 text-xs">
            {original && <span className="min-w-0 truncate text-accent-700">al posto di {original.name}</span>}
            {!readOnly && target && alternatives.length > 0 && (
              <button type="button" className="shrink-0 rounded-full bg-neutral-100 px-2.5 py-1 font-semibold text-neutral-600" onClick={() => setSwapping(true)}>
                Cambia
              </button>
            )}
          </p>
        )}
      </div>

      {missing && <p className="rounded-2xl bg-amber-500/10 px-3 py-2 text-xs text-amber-600">Qui manca l'attrezzatura e non c'è un'alternativa: fallo se puoi, oppure salta.</p>}

      <div className="space-y-1 text-sm">
        {target && <p className="font-semibold">{targetLabel({ ...target, exercise })}</p>}
        {target?.notes && <p className="text-xs text-neutral-500">{target.notes}</p>}
        {last && (
          <p className="truncate text-xs text-neutral-500">
            Ultima volta ({formatDay(last.date)}):{' '}
            {isCardio
              ? last.sets.map((s) => [s.distanceKm && `${s.distanceKm} km`, s.durationMin && `${s.durationMin}′`].filter(Boolean).join(' in ')).join(', ')
              : last.sets.map((s) => `${s.reps ?? '?'}${timed ? ' s' : s.loadKg ? `×${s.loadKg}` : ''}`).join(' · ')}
          </p>
        )}
        {suggestion && !readOnly && !done && <p className="text-xs text-accent-700">{suggestion.note}</p>}
        {isCardio && !readOnly && cardio.lastWeekKm > 0 && (
          <p className="text-xs text-neutral-500">
            Ultimi 7 giorni {cardio.lastWeekKm} km: resta sotto {cardio.weekCapKm} km questa settimana.
          </p>
        )}
      </div>

      <SetTrack item={item} onDelete={readOnly ? undefined : (setId, i) => confirm(`Eliminare la serie ${i + 1}?`) && remove.mutate(setId)} />

      <div className="mt-auto space-y-3">
        {rest ? (
          <RestTimer key={rest.until} until={rest.until} total={rest.total} next={planned ? `Serie ${n} di ${planned}` : `Serie ${n}`} onDone={onRestEnd} />
        ) : done && !more ? (
          <Completed sets={sets.length} planned={planned} readOnly={readOnly} />
        ) : null}

        {showInputs && timed && (
          <Hold
            seconds={parseDecimal(reps) ?? DEFAULT_HOLD_SEC}
            onSeconds={(s) => setReps(String(s))}
            set={planned && !done ? `Serie ${n} di ${planned}` : `Serie ${n}`}
            extra={done}
            pending={add.isPending}
            onStop={log}
          />
        )}
        {showInputs && !isCardio && !timed && (
          // The one thing to do now, big: which set out of how many.
          <p className="text-center font-display leading-none font-extrabold uppercase">
            <span className="block text-[11px] font-sans font-bold tracking-wider text-neutral-500">{done ? 'Serie extra' : 'Adesso'}</span>
            <span className="text-7xl tabular-nums">{n}</span>
            {planned && !done && <span className="text-3xl text-neutral-400">/{planned}</span>}
          </p>
        )}
        {showInputs &&
          !timed &&
          (isCardio ? (
            <div className="grid grid-cols-3 gap-2">
              <NumberField label="Minuti" value={minutes} onChange={setMinutes} />
              <NumberField label="Km" value={km} onChange={setKm} />
              <NumberField label="FC media" value={hr} onChange={setHr} numeric />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Stepper label="Ripetizioni" value={reps} onChange={setReps} step={1} />
              <Stepper label={exercise.kind === 'pesi' ? 'Kg' : 'Kg extra'} value={load} onChange={setLoad} step={exercise.kind === 'pesi' ? 2.5 : 1} />
            </div>
          ))}
        {add.error && <p className="text-sm text-red-600">{add.error.message}</p>}

        {!readOnly && !rest && (
          <>
            {showInputs ? (
              !timed && (
                <Button className="w-full py-4 text-base" disabled={add.isPending} onClick={() => log()}>
                  {setLabel} ✓
                </Button>
              )
            ) : (
              <Button className="w-full py-4 text-base" onClick={onNext}>
                {index + 1 < count ? 'Prossimo esercizio →' : 'Chiudi l’allenamento →'}
              </Button>
            )}
            {done && !more && !isCardio ? (
              <button type="button" className="w-full py-1 text-center text-sm text-neutral-500" onClick={() => setMore(true)}>
                + Serie extra
              </button>
            ) : (
              (!done || more) && (
                <button type="button" className="w-full py-1 text-center text-sm text-neutral-500" onClick={more ? () => setMore(false) : onNext}>
                  {more ? 'Basta così' : missing || !planned ? 'Prossimo esercizio →' : 'Salta esercizio'}
                </button>
              )
            )}
          </>
        )}
      </div>

      {swapping && target && <SwapSheet sessionId={sessionId} item={item} onClose={() => setSwapping(false)} />}
    </Card>
  )
}

// Planned sets as dots (filled when done) plus extra ones; each logged set is listed and deletable.
function SetTrack({ item, onDelete }: { item: SessionItem; onDelete?: (setId: number, i: number) => void }) {
  const { sets, target, exercise } = item
  const planned = target?.sets ?? 0
  const slots = Math.max(planned, sets.length)
  if (!slots) return null
  const isCardio = exercise.kind === 'cardio'
  return (
    <div className="space-y-2">
      {planned > 0 && (
        <div className="flex items-center gap-1.5">
          {Array.from({ length: slots }, (_, i) => (
            <span
              key={i}
              className={
                i < sets.length
                  ? i < planned
                    ? 'size-3 rounded-full bg-accent-600'
                    : 'size-3 rounded-full border-2 border-accent-600 bg-accent-600/40'
                  : 'size-3 rounded-full border-2 border-neutral-300'
              }
            />
          ))}
          <span className="ml-1 text-xs font-semibold text-neutral-500">
            {Math.min(sets.length, planned)}/{planned} serie{sets.length > planned ? ` +${sets.length - planned}` : ''}
          </span>
        </div>
      )}
      {sets.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {sets.map((s, i) => (
            <button
              key={s.id}
              type="button"
              disabled={!onDelete}
              onClick={() => onDelete?.(s.id, i)}
              className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-semibold tabular-nums"
            >
              {isCardio
                ? [s.durationMin && `${s.durationMin}′`, s.distanceKm && `${s.distanceKm} km`, s.distanceKm && s.durationMin && pace(s.distanceKm, s.durationMin), s.avgHr && `${s.avgHr} bpm`]
                    .filter(Boolean)
                    .join(' · ')
                : exercise.timed
                  ? `${s.reps ?? '?'} s`
                  : s.reps == null
                  ? `Serie ${i + 1}${s.loadKg ? ` · ${s.loadKg} kg` : ''}`
                  : `${s.reps}${s.loadKg ? ` × ${s.loadKg} kg` : ' rip.'}`}
              {onDelete && <span className="ml-1.5 text-neutral-400">✕</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Completed({ sets, planned, readOnly }: { sets: number; planned: number | null; readOnly: boolean }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-accent-600/10 p-4">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent-600 text-2xl font-bold text-white">✓</span>
      <div>
        <p className="font-display text-2xl leading-none font-extrabold uppercase">Esercizio completato</p>
        <p className="mt-1 text-xs text-neutral-600">
          {readOnly ? `${sets} ${sets === 1 ? 'serie' : 'serie'}` : planned ? `${sets} serie su ${planned}: basta così, passa al prossimo.` : 'Fatto: passa al prossimo.'}
        </p>
      </div>
    </div>
  )
}

function RestTimer({ until, total, next, onDone }: { until: number; total: number; next: string; onDone: () => void }) {
  const [now, setNow] = useState(Date.now())
  const [end, setEnd] = useState(until)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [])
  const left = Math.max(0, Math.ceil((end - now) / 1000))
  const ending = left > 0 && left <= 3
  // Last three seconds beep, the end beeps long.
  useEffect(() => {
    if (left > 0 && left <= 3) tick()
  }, [left])
  useEffect(() => {
    if (left > 0) return
    goSound()
    navigator.vibrate?.([200, 100, 200])
    const t = setTimeout(onDone, 1200)
    return () => clearTimeout(t)
  }, [left, onDone])

  return (
    <div className="space-y-3 rounded-2xl bg-accent-600 p-4 text-white">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[11px] font-bold tracking-wider uppercase">{left > 0 ? 'Recupero' : 'Vai!'}</p>
          <p className="text-xs font-semibold opacity-70">Poi: {next}</p>
        </div>
        <p key={ending ? left : 'run'} className={ending ? 'beat font-display text-6xl leading-none font-extrabold tabular-nums' : 'font-display text-6xl leading-none font-extrabold tabular-nums'}>
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
        </p>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-black/20">
        <div className="h-full bg-black transition-[width] duration-200" style={{ width: `${Math.min(1, left / total) * 100}%` }} />
      </div>
      <div className="flex gap-2">
        <button type="button" className="flex-1 rounded-full bg-black/15 py-2.5 text-xs font-bold uppercase" onClick={() => setEnd((e) => e + 15000)}>
          +15″
        </button>
        <button type="button" className="flex-1 rounded-full bg-black py-2.5 text-xs font-bold text-accent-600 uppercase" onClick={onDone}>
          Salta
        </button>
      </div>
    </div>
  )
}

/*
  Held positions (plank, wall sit): no reps to count. Pick the seconds, tap "Via", a 3-2-1
  countdown, then the clock runs up past the target (vibrating when it's reached) until "Stop",
  which logs the seconds actually held.
*/
function Hold({
  seconds,
  onSeconds,
  set,
  extra,
  pending,
  onStop,
}: {
  seconds: number
  onSeconds: (s: number) => void
  set: string
  extra: boolean
  pending: boolean
  onStop: (held: number) => void
}) {
  const [phase, setPhase] = useState<'idle' | 'count' | 'hold'>('idle')
  const [zero, setZero] = useState(0) // when the hold starts (end of the countdown)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (phase === 'idle') return
    const t = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(t)
  }, [phase])
  const countLeft = Math.ceil((zero - now) / 1000)
  const held = Math.max(0, Math.floor((now - zero) / 1000))
  const reached = phase === 'hold' && held >= seconds

  useEffect(() => {
    if (phase !== 'count') return
    if (countLeft <= 0) {
      goSound()
      navigator.vibrate?.(300)
      setPhase('hold')
    } else {
      tick()
      navigator.vibrate?.(60)
    }
  }, [phase, countLeft])
  // The last three seconds before the target beep; reaching it beeps long.
  const closing = phase === 'hold' && held < seconds && seconds - held <= 3
  useEffect(() => {
    if (closing) tick()
  }, [closing, held])
  useEffect(() => {
    if (!reached) return
    goSound()
    navigator.vibrate?.([200, 100, 200])
  }, [reached])

  const start = () => {
    const t = Date.now()
    setNow(t)
    setZero(t + 3000)
    setPhase('count')
  }
  const stop = () => {
    setPhase('idle')
    onStop(held)
  }

  if (phase === 'count')
    return (
      <div className="space-y-3 text-center">
        <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">In posizione</p>
        <p key={countLeft} className="beat font-display text-[8rem] leading-none font-extrabold text-accent-600 tabular-nums">
          {Math.max(1, countLeft)}
        </p>
        <Button variant="secondary" className="w-full" onClick={() => setPhase('idle')}>
          Annulla
        </Button>
      </div>
    )

  if (phase === 'hold')
    return (
      <div className="space-y-3">
        <div className="text-center">
          <p className={reached ? 'text-[11px] font-bold tracking-wider text-accent-600 uppercase' : 'text-[11px] font-bold tracking-wider text-neutral-500 uppercase'}>
            {reached ? 'Obiettivo raggiunto ✓ · fermati quando vuoi' : `Tieni · ${set}`}
          </p>
          <p className="font-display leading-none font-extrabold tabular-nums">
            <span key={closing ? held : 'run'} className={closing ? 'beat inline-block text-[7rem] text-accent-600' : 'text-[7rem]'}>
              {held}
            </span>
            <span className="text-3xl text-neutral-400">/{seconds} s</span>
          </p>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-neutral-200">
          <div className="h-full bg-accent-600 transition-[width] duration-100" style={{ width: `${Math.min(1, held / Math.max(1, seconds)) * 100}%` }} />
        </div>
        <Button className="w-full py-4 text-base" disabled={pending} onClick={stop}>
          Stop ✓
        </Button>
      </div>
    )

  return (
    <div className="space-y-3">
      <div className="text-center">
        <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">{extra ? 'Serie extra' : set} · tieni per</p>
        <div className="flex items-center justify-center gap-4">
          <button type="button" aria-label="5 secondi in meno" className="flex size-11 items-center justify-center rounded-full bg-neutral-200 text-xl font-bold" onClick={() => onSeconds(Math.max(5, seconds - 5))}>
            −
          </button>
          <p className="font-display leading-none font-extrabold tabular-nums">
            <span className="text-7xl">{seconds}</span>
            <span className="text-3xl text-neutral-400"> s</span>
          </p>
          <button type="button" aria-label="5 secondi in più" className="flex size-11 items-center justify-center rounded-full bg-neutral-200 text-xl font-bold" onClick={() => onSeconds(seconds + 5)}>
            +
          </button>
        </div>
      </div>
      <Button className="w-full py-4 text-base" onClick={start}>
        ▶ Via
      </Button>
    </div>
  )
}

const fmt = (n: number) => String(Math.round(n * 100) / 100)

function Stepper({ label, value, onChange, step }: { label: string; value: string; onChange: (v: string) => void; step: number }) {
  const bump = (d: number) => onChange(fmt(Math.max(0, (parseDecimal(value) ?? 0) + d)))
  return (
    <div className="rounded-2xl bg-neutral-100 p-2">
      <p className="text-center text-[10px] font-bold tracking-wider text-neutral-500 uppercase">{label}</p>
      <div className="flex items-center">
        <button type="button" aria-label={`${label} meno`} className="flex size-10 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-xl font-bold" onClick={() => bump(-step)}>
          −
        </button>
        <input
          inputMode="decimal"
          aria-label={label}
          value={value}
          placeholder="–"
          onChange={(e) => onChange(e.target.value)}
          onFocus={(e) => e.currentTarget.select()}
          className="w-full min-w-0 bg-transparent text-center font-display text-4xl font-extrabold tabular-nums outline-none placeholder:text-neutral-400"
        />
        <button type="button" aria-label={`${label} più`} className="flex size-10 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-xl font-bold" onClick={() => bump(step)}>
          +
        </button>
      </div>
    </div>
  )
}

function NumberField({ label, value, onChange, numeric }: { label: string; value: string; onChange: (v: string) => void; numeric?: boolean }) {
  return (
    <label className="block rounded-2xl bg-neutral-100 p-2">
      <span className="block text-center text-[10px] font-bold tracking-wider text-neutral-500 uppercase">{label}</span>
      <input
        inputMode={numeric ? 'numeric' : 'decimal'}
        value={value}
        placeholder="–"
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-w-0 bg-transparent text-center font-display text-3xl font-extrabold tabular-nums outline-none placeholder:text-neutral-400"
      />
    </label>
  )
}

function SwapSheet({ sessionId, item, onClose }: { sessionId: number; item: SessionItem; onClose: () => void }) {
  const swap = useSwap(sessionId)
  const target = item.target!
  return (
    <Sheet title="Cambia esercizio" onClose={onClose}>
      <p>Stesso movimento, con l'attrezzatura che hai qui.</p>
      <ul className="divide-y divide-neutral-200 rounded-2xl bg-neutral-100">
        {item.alternatives.map((a) => (
          <li key={a.id}>
            <button
              type="button"
              className="flex w-full items-center justify-between px-4 py-3 text-left text-neutral-900"
              disabled={swap.isPending}
              onClick={() => swap.mutate({ plannedExerciseId: target.exerciseId, exerciseId: a.id === target.exerciseId ? null : a.id }, { onSuccess: onClose })}
            >
              <span>{a.name}</span>
              {a.id === item.exercise.id ? (
                <span className="text-xs font-semibold text-accent-700">attuale</span>
              ) : (
                a.id === target.exerciseId && <span className="text-xs text-neutral-500">come da scheda</span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}

function FinishCard({ view, cards, onAdd }: { view: SessionView; cards: SessionItem[]; onAdd: () => void }) {
  const { session } = view
  const navigate = useNavigate()
  const finish = useFinishSession(session.id)
  const remove = useDeleteSession()
  const finished = !!session.finishedAt
  const [editing, setEditing] = useState(!finished)
  // Empty duration = time since the session started, measured when finishing.
  const elapsed = () => Math.min(180, Math.max(1, Math.round((Date.now() - new Date(session.createdAt).getTime()) / 60000)))
  const [minutes, setMinutes] = useState(session.durationMin ? String(Math.round(session.durationMin)) : '')
  const [rpe, setRpe] = useState<number | null>(session.rpe ?? null)
  const [notes, setNotes] = useState(session.notes ?? '')
  const doneCount = cards.filter(isDone).length
  const setCount = cards.reduce((s, c) => s + c.sets.length, 0)

  const save = () =>
    finish.mutate(
      { durationMin: parseDecimal(minutes) ?? elapsed(), rpe, notes: notes.trim() || null },
      { onSuccess: () => (finished ? setEditing(false) : navigate({ to: '/allenamento' })) },
    )

  return (
    <Card>
      <div>
        <p className="text-[11px] font-bold tracking-wider text-accent-600 uppercase">{finished ? 'Completata ✓' : 'Fine'}</p>
        <p className="mt-1 font-display text-4xl leading-[0.95] font-extrabold uppercase">{finished ? session.label : 'Com’è andata?'}</p>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Metric value={`${doneCount}/${cards.length}`} label="Esercizi" />
        <Metric value={setCount} label="Serie" />
        {finished ? <Metric value={Math.round(session.durationMin ?? 0)} unit="min" label="Durata" /> : <Metric value={elapsed()} unit="min" label="Finora" />}
      </div>

      {!editing ? (
        <>
          <div className="grid grid-cols-3 gap-3">
            <Metric value={session.rpe ?? '—'} label="Fatica" />
            <Metric value={session.kcalEst ? Math.round(session.kcalEst) : '—'} label="Kcal stimate" />
          </div>
          {session.notes && <p className="text-sm text-neutral-600">{session.notes}</p>}
          <div className="mt-auto space-y-2">
            <Link to="/allenamento" className="block rounded-full bg-accent-600 py-4 text-center text-base font-bold tracking-wide text-white uppercase">
              Torna a Oggi
            </Link>
            <button type="button" className="w-full py-1 text-center text-sm text-neutral-500" onClick={() => setEditing(true)}>
              Modifica fatica e note
            </button>
          </div>
        </>
      ) : (
        <>
          <div>
            <p className="mb-1.5 text-[11px] font-bold tracking-wider text-neutral-500 uppercase">Fatica (1 facile · 10 al limite)</p>
            <div className="grid grid-cols-5 gap-1.5">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setRpe(rpe === v ? null : v)}
                  className={
                    rpe === v
                      ? 'rounded-full bg-accent-600 py-2 font-display text-lg font-extrabold text-white'
                      : 'rounded-full bg-neutral-100 py-2 font-display text-lg font-extrabold text-neutral-600'
                  }
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <label className="w-24 shrink-0 rounded-2xl bg-neutral-100 px-3 py-2">
              <span className="block text-[10px] font-bold tracking-wider text-neutral-500 uppercase">Minuti</span>
              <input
                inputMode="numeric"
                value={minutes}
                placeholder={String(elapsed())}
                onChange={(e) => setMinutes(e.target.value)}
                className="w-full bg-transparent font-display text-2xl font-extrabold tabular-nums outline-none placeholder:text-neutral-400"
              />
            </label>
            <TextArea className="min-w-0 flex-1 resize-none text-sm" value={notes} placeholder="Note: spalla ok, ultima serie dura…" onChange={(e) => setNotes(e.target.value)} />
          </div>
          {finish.error && <p className="text-sm text-red-600">{finish.error.message}</p>}
          <div className="mt-auto space-y-2">
            <Button className="w-full py-4 text-base" disabled={finish.isPending} onClick={save}>
              {finished ? 'Salva' : 'Termina allenamento'}
            </Button>
            <div className="flex justify-between text-sm">
              {!finished ? (
                <button type="button" className="py-1 text-neutral-500" onClick={onAdd}>
                  + Esercizio fuori scheda
                </button>
              ) : (
                <button type="button" className="py-1 text-neutral-500" onClick={() => setEditing(false)}>
                  Annulla
                </button>
              )}
              <button
                type="button"
                className="py-1 text-red-600"
                disabled={remove.isPending}
                onClick={() => confirm('Eliminare questa sessione?') && remove.mutate(session.id, { onSuccess: () => navigate({ to: '/allenamento' }) })}
              >
                Elimina
              </button>
            </div>
          </div>
        </>
      )}
    </Card>
  )
}
