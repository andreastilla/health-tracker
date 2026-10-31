import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { SLOT_LABELS, type MealSlot } from '@/shared/nutrition'
import { Button, Macros } from '@/web/components/ui'
import { KIND_LABELS, STATUS_LABELS, useApprove, useDiscard, useProposal, type NutritionDraft, type Proposal, type TrainingDraft } from '@/web/lib/coach'
import { WEEKDAYS } from '@/web/lib/plans'
import { targetLabel, useExercises } from '@/web/lib/training'

export const Route = createFileRoute('/coach/$id')({ component: ProposalPage })

function ProposalPage() {
  const id = Number(Route.useParams().id)
  const { data, isLoading } = useProposal(id)
  const navigate = useNavigate()
  const approve = useApprove()
  const discard = useDiscard()

  if (isLoading) return <p className="text-sm text-neutral-500">Caricamento…</p>
  if (!data) return <p className="text-sm text-red-600">Proposta non trovata.</p>

  return (
    <section className="space-y-4">
      <Link to="/coach" className="text-sm text-neutral-500">
        ← Coach
      </Link>
      <header>
        <h1 className="text-2xl font-bold">{KIND_LABELS[data.kind]}</h1>
        <p className="text-sm text-neutral-500">
          {STATUS_LABELS[data.status]} · {data.model}
          {data.attempts > 1 ? ` · ${data.attempts} tentativi` : ''}
        </p>
      </header>

      {data.request && <p className="rounded-lg bg-neutral-50 p-3 text-sm">“{data.request}”</p>}

      {data.status === 'in_corso' && (
        <p className="animate-pulse rounded-lg bg-green-50 p-3 text-sm text-green-800">
          Il coach sta preparando la proposta: di solito ci vuole un minuto o due. Puoi lasciare la pagina e tornare.
        </p>
      )}
      {data.status === 'errore' && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{data.error}</p>}

      {data.explanation && <p className="whitespace-pre-line text-sm leading-relaxed">{data.explanation}</p>}
      {data.warnings.length > 0 && (
        <ul className="space-y-1 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          {data.warnings.map((w) => (
            <li key={w}>⚠ {w}</li>
          ))}
        </ul>
      )}

      {data.draft != null && (data.kind === 'piano_alimentare' ? <NutritionView d={data.draft as NutritionDraft} /> : <TrainingView d={data.draft as TrainingDraft} />)}

      {data.status === 'bozza' && (
        <div className="space-y-2">
          {(approve.error || discard.error) && <p className="text-sm text-red-600">{(approve.error ?? discard.error)!.message}</p>}
          <Button
            className="w-full"
            disabled={approve.isPending}
            onClick={() =>
              approve.mutate(data.id, {
                onSuccess: (r) =>
                  r.kind === 'scheda'
                    ? navigate({ to: '/allenamento/schede/$id', params: { id: String(r.appliedId) } })
                    : navigate({ to: '/piano' }),
              })
            }
          >
            Approva e attiva
          </Button>
          <Button variant="secondary" className="w-full" disabled={discard.isPending} onClick={() => discard.mutate(data.id)}>
            Scarta
          </Button>
        </div>
      )}
      {data.status === 'approvata' && (
        <p className="text-sm text-green-700">
          Approvata:{' '}
          {data.kind === 'scheda' ? (
            <Link to="/allenamento/schede/$id" params={{ id: String(data.appliedId) }} className="underline">
              apri la scheda
            </Link>
          ) : (
            <Link to="/piano" className="underline">
              apri il piano
            </Link>
          )}
          .
        </p>
      )}

      <Sent p={data} />
    </section>
  )
}

function NutritionView({ d }: { d: NutritionDraft }) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-neutral-50 p-3 text-sm">
        <p className="font-semibold">{d.name}</p>
        <p className="text-neutral-600">
          Target {d.kcalTarget} kcal · P {d.protein} · C {d.carbs} · G {d.fat} g (calcolati dall'app)
        </p>
      </div>
      {d.slots.map((slot) => (
        <div key={slot}>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-400">
            {SLOT_LABELS[slot as MealSlot]} · ~{d.budgets[slot as MealSlot]} kcal
          </h2>
          <ul className="divide-y divide-neutral-100">
            {d.options
              .filter((o) => o.mealSlot === slot)
              .map((o) => (
                <li key={o.name} className="py-2">
                  <p className="font-medium">{o.name}</p>
                  <Macros {...o.totals} />
                  <p className="text-xs text-neutral-500">{o.items.map((i) => `${i.quantity} ${i.unit} ${i.name}`).join(' · ')}</p>
                </li>
              ))}
          </ul>
        </div>
      ))}
      {d.missingProducts.length > 0 && (
        <div className="rounded-lg border border-neutral-200 p-3 text-sm">
          <p className="mb-1 font-semibold">Da aggiungere al catalogo</p>
          <ul className="space-y-1">
            {d.missingProducts.map((m) => (
              <li key={m.name}>
                <b className="font-medium">{m.name}</b>
                {m.why && <span className="text-neutral-500"> · {m.why}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function TrainingView({ d }: { d: TrainingDraft }) {
  const { data: catalog } = useExercises('')
  const byId = new Map((catalog ?? []).map((e) => [e.id, e]))
  return (
    <div className="space-y-3">
      <div className="rounded-lg bg-neutral-50 p-3 text-sm">
        <p className="font-semibold">{d.name}</p>
        <p className="text-neutral-600">{[d.goal, d.weeks && `${d.weeks} settimane`].filter(Boolean).join(' · ')}</p>
        {d.notes && <p className="mt-1 text-neutral-600">{d.notes}</p>}
      </div>
      {d.days.map((day, i) => (
        <div key={day.name} className="space-y-1 rounded-lg border border-neutral-200 p-3">
          <div className="flex items-baseline justify-between">
            <p className="font-semibold">{day.name}</p>
            <p className="text-xs text-neutral-500">
              {day.weekday ? WEEKDAYS[day.weekday - 1] : 'giorno libero'} · ~{d.estimatedMinutes[i]} min
            </p>
          </div>
          <ul className="space-y-1 text-sm">
            {day.exercises.map((e, j) => {
              const ex = byId.get(e.exerciseId)
              return (
                <li key={j}>
                  <div className="flex flex-wrap justify-between gap-x-2">
                    <span>{ex?.name ?? `#${e.exerciseId}`}</span>
                    <span className="text-neutral-500">{ex ? targetLabel({ ...e, exercise: ex }) : ''}</span>
                  </div>
                  {e.notes && e.notes.toLowerCase() !== ex?.name.toLowerCase() && <p className="text-xs text-neutral-500">{e.notes}</p>}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}

// Transparency: exactly what left the server.
function Sent({ p }: { p: Proposal }) {
  return (
    <details className="text-xs text-neutral-500">
      <summary className="cursor-pointer">Cosa è stato inviato al modello</summary>
      <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded bg-neutral-50 p-2">{JSON.stringify(p.sent, null, 1)}</pre>
    </details>
  )
}
