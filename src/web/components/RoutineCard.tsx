import { useEffect, useState } from 'react'
import { Button } from '@/web/components/ui'
import { buzz } from '@/web/lib/haptics'
import { go as goSound, tick, unlockAudio } from '@/web/lib/sound'
import type { Drill, Routine } from '@/shared/routines'

/*
  Warm-up / cool-down card of the session. Shows the drills of the day with their time; "Inizia"
  runs them back to back as a guided timer (beeps in the last 3 seconds, a long one at each change,
  "cambia lato" halfway through sided drills). The clock follows timestamps, so it stays right when
  the phone locks. Finishing the last drill marks it done; "Salta" just moves on.
*/

const LABELS = { warmup: 'Riscaldamento', cooldown: 'Defaticamento' } as const

const dur = (x: Drill) => (x.sided ? `${x.sec / 2}″ per lato` : x.sec >= 120 ? `${Math.round(x.sec / 60)}′` : `${x.sec}″`)
export const routineMinutes = (r: Routine) => Math.max(1, Math.round(r.sec / 60))

type Run = { i: number; endAt: number; pausedLeft: number | null }

export function RoutineCard({
  part,
  routine,
  done,
  readOnly,
  onFinish,
  onSkip,
}: {
  part: 'warmup' | 'cooldown'
  routine: Routine
  done: boolean
  readOnly: boolean
  onFinish: () => void
  onSkip: () => void
}) {
  const [run, setRun] = useState<Run | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!run) return
    const t = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(t)
  }, [run])

  const drill = run ? routine.drills[run.i] : undefined
  const left = run ? (run.pausedLeft ?? Math.max(0, Math.ceil((run.endAt - now) / 1000))) : 0
  // Sided drills: first half on one side, then switch.
  const side = drill?.sided ? (left > drill.sec / 2 ? 1 : 2) : null

  // Next drill (or the end) when the time is up.
  useEffect(() => {
    if (!run || run.pausedLeft !== null || left > 0) return
    goSound()
    buzz([200, 100, 200])
    const next = run.i + 1
    if (next >= routine.drills.length) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the timer moves on to its next phase when the clock gets there
      setRun(null)
      onFinish()
    } else setRun({ i: next, endAt: Date.now() + routine.drills[next]!.sec * 1000, pausedLeft: null })
    // Only when the countdown reaches zero.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left === 0 && !!run && run.pausedLeft === null])
  useEffect(() => {
    if (run && run.pausedLeft === null && left > 0 && left <= 3) tick()
    // The beep follows the seconds.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left])
  useEffect(() => {
    if (side !== 2) return
    goSound()
    buzz(300)
  }, [side])

  const start = (i = 0) => {
    unlockAudio()
    setRun({ i, endAt: Date.now() + routine.drills[i]!.sec * 1000, pausedLeft: null })
  }
  const pause = () =>
    run && setRun(run.pausedLeft === null ? { ...run, pausedLeft: left } : { ...run, endAt: Date.now() + run.pausedLeft * 1000, pausedLeft: null })
  const skipDrill = () => run && setRun({ ...run, endAt: Date.now(), pausedLeft: null })

  if (run && drill) {
    const next = routine.drills[run.i + 1]
    const ending = run.pausedLeft === null && left > 0 && left <= 3
    const doneSec = routine.drills.slice(0, run.i).reduce((s, x) => s + x.sec, 0) + (drill.sec - left)
    return (
      <div className="flex h-full flex-col gap-3">
        <div>
          <p className="text-[11px] font-bold tracking-wider text-accent-600 uppercase">
            {LABELS[part]} · {run.i + 1}/{routine.drills.length}
          </p>
          <p className="mt-1 font-display text-4xl leading-[0.95] font-extrabold uppercase">{drill.name}</p>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-neutral-200">
          <div className="h-full bg-accent-600 transition-[width] duration-200" style={{ width: `${Math.min(1, doneSec / routine.sec) * 100}%` }} />
        </div>
        <p className="text-sm text-neutral-600">{drill.how}</p>
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          {side && (
            <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">{side === 1 ? 'Primo lato' : 'Cambia lato · secondo lato'}</p>
          )}
          <p
            key={ending ? left : 'run'}
            className={`font-display text-[7rem] leading-none font-extrabold tabular-nums ${ending ? 'beat text-accent-600' : ''}`}
          >
            {left >= 60 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : left}
          </p>
          {run.pausedLeft !== null && <p className="text-xs font-bold tracking-wider text-neutral-500 uppercase">In pausa</p>}
        </div>
        <p className="text-xs text-neutral-500">{next ? `Poi: ${next.name}` : part === 'warmup' ? 'Poi: il primo esercizio' : 'Poi: fine allenamento'}</p>
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={pause}>
            {run.pausedLeft === null ? 'Pausa' : 'Riprendi'}
          </Button>
          <Button variant="secondary" className="flex-1" onClick={skipDrill}>
            Avanti ›
          </Button>
        </div>
        <button type="button" className="py-1 text-center text-sm text-neutral-500" onClick={() => setRun(null)}>
          Interrompi
        </button>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col gap-3">
      <div>
        <p className="text-[11px] font-bold tracking-wider text-accent-600 uppercase">
          {done ? 'Fatto ✓' : part === 'warmup' ? 'Prima di iniziare' : 'Per chiudere'} · ~{routineMinutes(routine)}′
        </p>
        <p className="mt-1 font-display text-4xl leading-[0.95] font-extrabold uppercase">{LABELS[part]}</p>
      </div>
      <ol className="no-scrollbar min-h-0 flex-1 divide-y divide-neutral-200 overflow-y-auto text-sm">
        {routine.drills.map((x, i) => (
          <li key={x.id}>
            <button
              type="button"
              className="flex w-full items-baseline justify-between gap-3 py-2 text-left"
              onClick={() => setOpen(open === x.id ? null : x.id)}
            >
              <span className="min-w-0">
                <span className="mr-2 text-xs font-bold text-neutral-400 tabular-nums">{i + 1}</span>
                {x.name}
              </span>
              <span className="shrink-0 text-xs font-semibold text-neutral-500">{dur(x)}</span>
            </button>
            {open === x.id && <p className="pb-2 pl-5 text-xs text-neutral-600">{x.how}</p>}
          </li>
        ))}
      </ol>
      {routine.tip && <p className="rounded-2xl bg-neutral-100 px-3 py-2 text-xs text-neutral-600">{routine.tip}</p>}
      {!readOnly && (
        <div className="space-y-2">
          <Button className="w-full py-4 text-base" onClick={() => start()}>
            {done ? '▶ Rifai' : '▶ Inizia'}
          </Button>
          <button type="button" className="w-full py-1 text-center text-sm text-neutral-500" onClick={onSkip}>
            {done ? 'Avanti' : 'Salta'}
          </button>
        </div>
      )}
    </div>
  )
}
