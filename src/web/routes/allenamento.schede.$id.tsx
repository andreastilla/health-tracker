import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { ExercisePicker } from '@/web/components/ExercisePicker'
import { Button, Field, Input, Loading, TextArea } from '@/web/components/ui'
import { parseDecimal } from '@/web/lib/num'
import { LEVEL_RANGES } from '@/shared/training'
import { WEEKDAYS } from '@/web/lib/plans'
import { useDeleteProgram, useProgram, useSaveProgram, type FullProgram, type ProgramInput } from '@/web/lib/training'
import { ask } from '@/web/components/Confirm'

export const Route = createFileRoute('/allenamento/schede/$id')({ component: ProgramPage })

function ProgramPage() {
  const { id } = Route.useParams()
  if (id === 'nuova') return <ProgramEditor />
  return <ExistingProgram id={Number(id)} />
}

function ExistingProgram({ id }: { id: number }) {
  const { data, isLoading } = useProgram(id)
  if (isLoading) return <Loading />
  if (!data) return <p className="text-sm text-red-600">Scheda non trovata.</p>
  return <ProgramEditor key={data.program.updatedAt} full={data} />
}

// Numbers are edited as text and parsed on save.
const NUMS = ['sets', 'repsMin', 'repsMax', 'targetLoadKg', 'targetRpe', 'restSec', 'durationMin', 'distanceKm', 'hrZone'] as const
type NumKey = (typeof NUMS)[number]
type ExRow = { key: number; exerciseId: number; name: string; kind: string; timed: boolean; targetPace: string; cardioType: string; notes: string; levels: string } & Record<NumKey, string>
type DayRow = { key: number; id?: number; name: string; weekday: string; exercises: ExRow[] }

let nextKey = 0
const s = (v: number | string | null | undefined) => (v === null || v === undefined ? '' : String(v))

const toDays = (full?: FullProgram): DayRow[] =>
  full?.days.map((d) => ({
    key: nextKey++,
    id: d.id,
    name: d.name,
    weekday: s(d.weekday),
    exercises: d.exercises.map((e) => ({
      key: nextKey++,
      exerciseId: e.exerciseId,
      name: e.exercise.name,
      kind: e.exercise.kind,
      timed: e.exercise.timed,
      targetPace: s(e.targetPace),
      cardioType: s(e.cardioType),
      notes: s(e.notes),
      levels: `${e.minLevel}-${e.maxLevel}`,
      ...(Object.fromEntries(NUMS.map((k) => [k, s(e[k])])) as Record<NumKey, string>),
    })),
  })) ?? [{ key: nextKey++, name: 'Giorno A', weekday: '', exercises: [] }]

function ProgramEditor({ full }: { full?: FullProgram }) {
  const navigate = useNavigate()
  const save = useSaveProgram(full?.program.id)
  const remove = useDeleteProgram()
  const [name, setName] = useState(full?.program.name ?? '')
  const [goal, setGoal] = useState(full?.program.goal ?? '')
  const [weeks, setWeeks] = useState(s(full?.program.weeks))
  const [notes, setNotes] = useState(full?.program.notes ?? '')
  const [days, setDays] = useState<DayRow[]>(() => toDays(full))

  const updateDay = (key: number, patch: Partial<DayRow>) => setDays((all) => all.map((d) => (d.key === key ? { ...d, ...patch } : d)))
  const updateEx = (dayKey: number, exKey: number, patch: Partial<ExRow>) =>
    setDays((all) =>
      all.map((d) => (d.key === dayKey ? { ...d, exercises: d.exercises.map((e) => (e.key === exKey ? { ...e, ...patch } : e)) } : d)),
    )

  const submit = () => {
    const input: ProgramInput = {
      name: name.trim(),
      goal: goal.trim() || null,
      weeks: parseDecimal(weeks),
      notes: notes.trim() || null,
      days: days.map((d) => ({
        id: d.id ?? null,
        name: d.name.trim() || 'Giorno',
        weekday: parseDecimal(d.weekday),
        exercises: d.exercises.map((e) => ({
          exerciseId: e.exerciseId,
          targetPace: e.targetPace.trim() || null,
          cardioType: e.cardioType.trim() || null,
          notes: e.notes.trim() || null,
          minLevel: Number(e.levels.split('-')[0]),
          maxLevel: Number(e.levels.split('-')[1]),
          ...(Object.fromEntries(NUMS.map((k) => [k, parseDecimal(e[k])])) as Record<NumKey, number | null>),
        })),
      })),
    }
    save.mutate(input, { onSuccess: () => navigate({ to: '/allenamento/schede' }) })
  }

  return (
    <section className="space-y-5">
      <Link to="/allenamento/schede" className="text-sm text-neutral-500">
        ← Schede
      </Link>
      <div className="space-y-3">
        <Field label="Nome">
          <Input value={name} placeholder="es. Full body 3 giorni" onChange={(e) => setName(e.target.value)} />
        </Field>
        <div className="grid grid-cols-[1fr_6rem] gap-3">
          <Field label="Obiettivo">
            <Input value={goal} placeholder="es. forza + 10 km" onChange={(e) => setGoal(e.target.value)} />
          </Field>
          <Field label="Settimane">
            <Input inputMode="numeric" value={weeks} onChange={(e) => setWeeks(e.target.value)} />
          </Field>
        </div>
        <Field label="Note">
          <TextArea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </div>

      {days.map((d) => (
        <div key={d.key} className="space-y-3 rounded-2xl bg-neutral-50 p-4">
          <div className="flex gap-2">
            <Input value={d.name} onChange={(e) => updateDay(d.key, { name: e.target.value })} />
            <select
              className="shrink-0 rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-900 px-2"
              value={d.weekday}
              onChange={(e) => updateDay(d.key, { weekday: e.target.value })}
            >
              <option value="">Qualsiasi</option>
              {WEEKDAYS.map((w, i) => (
                <option key={w} value={i + 1}>
                  {w.slice(0, 3)}
                </option>
              ))}
            </select>
          </div>

          {d.exercises.map((e) => {
            const num = (k: NumKey, label: string) => (
              <Field label={label}>
                <Input inputMode="decimal" value={e[k]} onChange={(ev) => updateEx(d.key, e.key, { [k]: ev.target.value })} />
              </Field>
            )
            return (
              <div key={e.key} className="space-y-2 rounded-2xl bg-neutral-100 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-medium">{e.name}</p>
                  <button
                    type="button"
                    className="text-sm text-red-600"
                    onClick={() => updateDay(d.key, { exercises: d.exercises.filter((x) => x.key !== e.key) })}
                  >
                    Togli
                  </button>
                </div>
                {e.kind === 'cardio' ? (
                  <>
                    <div className="grid grid-cols-4 gap-2">
                      {num('durationMin', 'min')}
                      {num('distanceKm', 'km')}
                      <Field label="Passo">
                        <Input value={e.targetPace} placeholder="6:00/km" onChange={(ev) => updateEx(d.key, e.key, { targetPace: ev.target.value })} />
                      </Field>
                      {num('hrZone', 'Zona')}
                    </div>
                    <Input value={e.cardioType} placeholder="Tipo (es. fondo lento, 6×400 m)" onChange={(ev) => updateEx(d.key, e.key, { cardioType: ev.target.value })} />
                  </>
                ) : (
                  <div className="grid grid-cols-5 gap-2">
                    {num('sets', 'Serie')}
                    {num('repsMin', e.timed ? 'Sec. min' : 'Rip. min')}
                    {num('repsMax', e.timed ? 'Sec. max' : 'Rip. max')}
                    {num('targetLoadKg', 'kg')}
                    {num('restSec', 'Rec. s')}
                  </div>
                )}
                <div className="flex gap-2">
                  <Input value={e.notes} placeholder="Note tecniche" onChange={(ev) => updateEx(d.key, e.key, { notes: ev.target.value })} />
                  <select
                    className="shrink-0 rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-900 px-2 text-sm"
                    value={e.levels}
                    onChange={(ev) => updateEx(d.key, e.key, { levels: ev.target.value })}
                    aria-label="Versioni"
                  >
                    {LEVEL_RANGES.map((r) => (
                      <option key={`${r.min}-${r.max}`} value={`${r.min}-${r.max}`}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )
          })}

          <ExercisePicker
            onPick={(ex) =>
              updateDay(d.key, {
                exercises: [
                  ...d.exercises,
                  {
                    key: nextKey++,
                    exerciseId: ex.id,
                    name: ex.name,
                    kind: ex.kind,
                    timed: ex.timed,
                    targetPace: '',
                    cardioType: '',
                    notes: '',
                    levels: '1-3',
                    ...(Object.fromEntries(NUMS.map((k) => [k, ''])) as Record<NumKey, string>),
                    ...(ex.kind === 'cardio' ? { durationMin: '30' } : ex.timed ? { sets: '3', repsMin: '30', repsMax: '45', restSec: '45' } : { sets: '3', repsMin: '8', repsMax: '12', restSec: '90' }),
                  },
                ],
              })
            }
          />
          {days.length > 1 && (
            <button type="button" className="text-sm text-red-600" onClick={() => setDays((all) => all.filter((x) => x.key !== d.key))}>
              Elimina giorno
            </button>
          )}
        </div>
      ))}

      <Button
        variant="secondary"
        className="w-full"
        onClick={() => setDays((all) => [...all, { key: nextKey++, name: `Giorno ${String.fromCharCode(65 + all.length)}`, weekday: '', exercises: [] }])}
      >
        + Giorno
      </Button>

      {save.error && <p className="text-sm text-red-600">{save.error.message}</p>}
      <Button className="w-full" disabled={!name.trim() || save.isPending} onClick={submit}>
        Salva scheda
      </Button>
      {full && (
        <Button
          variant="danger"
          className="w-full"
          disabled={remove.isPending}
          onClick={() =>
            ask(`Eliminare la scheda "${full.program.name}"?`, { message: 'Le sessioni fatte restano.' }).then(
              (ok) => void (ok && remove.mutateAsync(full.program.id).then(() => navigate({ to: '/allenamento/schede', replace: true }))),
            )
          }
        >
          Elimina scheda
        </Button>
      )}
    </section>
  )
}
