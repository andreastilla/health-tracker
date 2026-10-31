import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { MealCard } from '@/web/components/MealCard'
import { Bar, Button, Input, Metric, Ring, Segmented } from '@/web/components/ui'
import { MEAL_SLOTS, addDays, rankOptions, sumMacros, weekdayOf } from '@/shared/nutrition'
import { useCoachStatus } from '@/web/lib/coach'
import { formatDay, todayISO, useDay, useSaveWeight, useSetDayType, type DayView } from '@/web/lib/diary'
import { parseDecimal } from '@/web/lib/num'

export const Route = createFileRoute('/alimentazione')({
  validateSearch: (s: Record<string, unknown>): { d?: string } =>
    typeof s.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.d) ? { d: s.d } : {},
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
          <h1 className="text-5xl">{date === todayISO() ? 'Oggi' : date === addDays(todayISO(), -1) ? 'Ieri' : 'Diario'}</h1>
          <p className="text-sm capitalize text-neutral-500">{formatDay(date)}</p>
        </div>
        <button type="button" className="px-2 py-1 text-xl text-neutral-400" onClick={() => go(1)} aria-label="Giorno successivo">
          ›
        </button>
      </header>

      {isLoading ? (
        <p className="text-sm text-neutral-500">Caricamento…</p>
      ) : error || !data ? (
        <p className="text-sm text-red-600">{error?.message ?? 'Errore'}</p>
      ) : (
        <Day day={data} />
      )}
    </section>
  )
}

function Day({ day }: { day: DayView }) {
  const setType = useSetDayType(day.date)
  const eaten = sumMacros(day.entries)
  const target = day.target
  const remaining = target ? Math.round(target.kcal - eaten.kcal) : null

  // Re-planning: rank the options of slots with nothing eaten yet against what is left.
  const slots = day.plan?.slots ?? []
  const open = slots.filter((s) => !day.entries.some((e) => e.mealSlot === s.slot))
  const fits =
    remaining !== null
      ? rankOptions(
          remaining,
          open.map((s) => ({ slot: s.slot, options: s.options.map((o) => ({ id: o.id, kcal: o.totals.kcal })) })),
        )
      : new Map()

  return (
    <>
      {target ? (
        <div className="space-y-5 rounded-3xl bg-neutral-50 p-5">
          <div className="flex items-center gap-5">
            <Ring value={eaten.kcal / target.kcal} size={156}>
              <p className={remaining! < 0 ? 'font-display text-5xl leading-none font-extrabold text-amber-500' : 'font-display text-5xl leading-none font-extrabold'}>
                {Math.abs(remaining!)}
              </p>
              <p className="mt-1 text-[10px] font-semibold tracking-wider text-neutral-500 uppercase">{remaining! < 0 ? 'kcal oltre' : 'kcal rimaste'}</p>
            </Ring>
            <div className="space-y-4">
              <Metric value={Math.round(eaten.kcal)} label="Mangiate" />
              <Metric value={target.kcal} label="Target" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Bar label="Prot." value={eaten.protein} target={target.protein} />
            <Bar label="Carb." value={eaten.carbs} target={target.carbs} />
            <Bar label="Grassi" value={eaten.fat} target={target.fat} />
          </div>
          <Segmented
            value={day.dayType}
            options={[
              { value: 'normale', label: 'Giorno normale' },
              { value: 'allenamento', label: 'Allenamento' },
            ]}
            onChange={(t) => setType.mutate(t)}
          />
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
  if (!data?.enabled || !data.hasTargets) return null
  if (data.lastReviewAt && Date.now() - new Date(data.lastReviewAt).getTime() < 6 * 86_400_000) return null
  return (
    <Link to="/coach/chat" className="block rounded-2xl bg-accent-50 p-4 ring-1 ring-accent-200 text-sm text-accent-800">
      È domenica: fai la <b>revisione settimanale</b> con il coach →
    </Link>
  )
}
