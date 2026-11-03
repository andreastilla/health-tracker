import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { MealCard } from '@/web/components/MealCard'
import { Button, Input, Loading, Metric, Ring } from '@/web/components/ui'
import { MEAL_SLOTS, addDays, catchUpFactor, rankOptions, sumMacros, weekdayOf, type MealSlot } from '@/shared/nutrition'
import { useCoachStatus } from '@/web/lib/coach'
import { formatDay, todayISO, useDay, useSaveWeight, useSetDayType, type DayView } from '@/web/lib/diary'
import { parseDecimal } from '@/web/lib/num'

export const Route = createFileRoute('/alimentazione')({
  validateSearch: (s: Record<string, unknown>): { d?: string } => (typeof s.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.d) ? { d: s.d } : {}),
  component: Today,
})

function Today() {
  const { d } = Route.useSearch()
  const date = d ?? todayISO()
  const navigate = useNavigate()
  const go = (n: number) => {
    const next = addDays(date, n)
    navigate({ to: '/alimentazione', search: next === todayISO() ? {} : { d: next } })
  }
  const { data, isLoading, error } = useDay(date)

  return (
    <section className="space-y-4">
      <header className="flex items-center justify-between">
        <button type="button" className="px-2 py-1 text-xl text-neutral-400" onClick={() => go(-1)} aria-label="Giorno precedente">
          ‹
        </button>
        <div className="text-center">
          <h1 className="text-4xl">{date === todayISO() ? 'Oggi' : date === addDays(todayISO(), -1) ? 'Ieri' : 'Diario'}</h1>
          <p className="text-sm text-neutral-500 capitalize">{formatDay(date)}</p>
        </div>
        <button type="button" className="px-2 py-1 text-xl text-neutral-400" onClick={() => go(1)} aria-label="Giorno successivo">
          ›
        </button>
      </header>

      {isLoading ? <Loading /> : error || !data ? <p className="text-sm text-red-600">{error?.message ?? 'Errore'}</p> : <Day day={data} />}
    </section>
  )
}

const DAY_TYPES = [
  ['normale', 'Giorno normale'],
  ['allenamento', 'Allenamento'],
] as const

function Day({ day }: { day: DayView }) {
  const setType = useSetDayType(day.date)
  const eaten = sumMacros(day.entries)
  const target = day.target
  const remaining = target ? Math.round(target.kcal - eaten.kcal) : null

  // Re-planning: rank the options of slots with nothing eaten yet against what is left.
  const slots = day.plan?.slots ?? []
  const open = slots.filter((s) => !day.entries.some((e) => e.mealSlot === s.slot) && !day.skipped.includes(s.slot))
  const fits =
    remaining !== null
      ? rankOptions(
          remaining,
          open.map((s) => ({ slot: s.slot, options: s.options.map((o) => ({ id: o.id, kcal: o.totals.kcal })) })),
        )
      : new Map()

  // Skipped meals: the meals still to eat grow (up to +40%) so the day still reaches its target.
  const plannedLeft = open.reduce((sum, s) => {
    const o = s.options.find((x) => x.id === day.suggestions[s.slot]) ?? s.options[0]
    return sum + (o?.totals.kcal ?? 0)
  }, 0)
  const scale = remaining !== null ? catchUpFactor(remaining, plannedLeft, day.skipped.length > 0) : 1

  // Today only: the meal of the current hour starts open, the others folded.
  const likely = day.date === todayISO() ? slotAt(new Date().getHours()) : null

  return (
    <>
      {target ? (
        // Compact on purpose: the meals below are what the page is for.
        <div className="space-y-3 rounded-3xl bg-neutral-50 p-4">
          <div className="flex items-center gap-4">
            <Ring value={eaten.kcal / target.kcal} size={92}>
              <p
                className={
                  remaining! < 0 ? 'font-display text-3xl leading-none font-extrabold text-amber-500' : 'font-display text-3xl leading-none font-extrabold'
                }
              >
                {Math.abs(remaining!)}
              </p>
              <p className="mt-0.5 text-[9px] font-semibold tracking-wider text-neutral-500 uppercase">{remaining! < 0 ? 'oltre' : 'rimaste'}</p>
            </Ring>
            <div className="min-w-0 flex-1 space-y-2.5">
              <p className="text-sm text-neutral-500">
                <b className="font-display text-2xl leading-none font-extrabold text-neutral-900">{Math.round(eaten.kcal)}</b> / {target.kcal} kcal
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                <MiniBar label="P" value={eaten.protein} target={target.protein} />
                <MiniBar label="C" value={eaten.carbs} target={target.carbs} />
                <MiniBar label="G" value={eaten.fat} target={target.fat} />
              </div>
            </div>
          </div>
          <div className="flex rounded-full bg-neutral-100 p-0.5 text-xs">
            {DAY_TYPES.map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setType.mutate(value)}
                className={
                  day.dayType === value
                    ? 'flex-1 rounded-full bg-neutral-900 py-1.5 font-semibold text-neutral-50'
                    : 'flex-1 rounded-full py-1.5 font-semibold text-neutral-500'
                }
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3 rounded-3xl bg-neutral-50 p-5">
          <Metric value={Math.round(eaten.kcal)} label="Kcal mangiate" size="lg" />
          <p className="text-sm text-neutral-600">
            <Link to="/profilo" className="font-semibold text-accent-700">
              Completa il profilo e pesati
            </Link>{' '}
            per avere il tuo target.
          </p>
        </div>
      )}

      {day.date === todayISO() && weekdayOf(day.date) === 7 && <ReviewReminder />}

      <Weight key={day.date} date={day.date} weight={day.weight} />

      {MEAL_SLOTS.map((slot) => (
        <MealCard
          key={`${day.date}-${slot}`}
          date={day.date}
          slot={slot}
          entries={day.entries.filter((e) => e.mealSlot === slot)}
          options={slots.find((s) => s.slot === slot)?.options ?? []}
          suggestedId={day.suggestions[slot]}
          fits={fits.get(slot)}
          defaultOpen={slot === likely}
          skipped={day.skipped.includes(slot)}
          scale={scale}
        />
      ))}
    </>
  )
}

// Quick weigh-in: an input while missing, a single line once logged (tap to change).
function Weight({ date, weight }: { date: string; weight: DayView['weight'] }) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(weight ? String(weight.weightKg) : '')
  const save = useSaveWeight(date)

  if (weight && !editing) {
    return (
      <button type="button" className="w-full text-left text-sm text-neutral-500" onClick={() => setEditing(true)}>
        Peso: <b className="text-neutral-800">{weight.weightKg.toLocaleString('it-IT')} kg</b>
      </button>
    )
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const kg = parseDecimal(value)
    if (kg) save.mutate({ weightKg: kg }, { onSuccess: () => setEditing(false) })
  }
  return (
    <form onSubmit={submit} className="space-y-1">
      <div className="flex gap-2">
        <Input inputMode="decimal" placeholder="Peso di oggi (kg)" value={value} onChange={(e) => setValue(e.target.value)} />
        <Button type="submit" variant="secondary" disabled={save.isPending}>
          Salva
        </Button>
      </div>
      {save.error && <p className="text-sm text-red-600">{save.error.message}</p>}
    </form>
  )
}

// Sundays: nudge the weekly review unless one was done in the last 6 days.
function ReviewReminder() {
  const { data } = useCoachStatus()
  const [now] = useState(() => Date.now())
  if (!data?.enabled || !data.hasTargets) return null
  if (data.lastReviewAt && now - new Date(data.lastReviewAt).getTime() < 6 * 86_400_000) return null
  return (
    <Link to="/coach/chat" className="block rounded-2xl bg-accent-50 p-4 text-sm text-accent-800 ring-1 ring-accent-200">
      È domenica: fai la <b>revisione settimanale</b> con il coach →
    </Link>
  )
}

// Macro progress in a third of a narrow column: letter, eaten/target, a thin bar (amber past 100%).
function MiniBar({ label, value, target }: { label: string; value: number; target: number }) {
  const over = value > target
  return (
    <div className="space-y-1">
      <p className="flex items-baseline justify-between text-[11px] leading-none">
        <span className="font-semibold text-neutral-500">{label}</span>
        <span className={over ? 'font-semibold text-amber-600' : 'text-neutral-700'}>
          {Math.round(value)}
          <span className="text-neutral-400">/{Math.round(target)}</span>
        </span>
      </p>
      <div className="h-1 overflow-hidden rounded-full bg-neutral-200">
        <div
          className={over ? 'h-full rounded-full bg-amber-500' : 'h-full rounded-full bg-accent-600'}
          style={{ width: `${Math.min(100, (value / target) * 100)}%` }}
        />
      </div>
    </div>
  )
}

// The meal you are most likely logging at this hour.
function slotAt(hour: number): MealSlot {
  if (hour >= 5 && hour < 10) return 'colazione'
  if (hour >= 10 && hour < 12) return 'spuntino'
  if (hour >= 12 && hour < 15) return 'pranzo'
  if (hour >= 15 && hour < 18) return 'merenda'
  return 'cena'
}
