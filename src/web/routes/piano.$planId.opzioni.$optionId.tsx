import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { ItemsEditor, rowMacros, rowsFromItems, rowsValid } from '@/web/components/ItemsEditor'
import { Button, Field, Input, Loading, Macros } from '@/web/components/ui'
import { SLOT_LABELS, sumMacros } from '@/shared/nutrition'
import { useDeleteOption, useDuplicateOption, usePlan, useSaveOption, type PlanOption } from '@/web/lib/plans'
import { ask } from '@/web/components/Confirm'
import { Prep } from '@/web/components/Prep'

export const Route = createFileRoute('/piano/$planId/opzioni/$optionId')({ component: OptionPage })

function OptionPage() {
  const { planId, optionId } = Route.useParams()
  const { data, isLoading } = usePlan(Number(planId))
  const option = data?.slots.flatMap((s) => s.options).find((o) => o.id === Number(optionId))

  if (isLoading) return <Loading />
  if (!option) return <p className="text-sm text-red-600">Opzione non trovata.</p>
  return <OptionEditor key={option.id} option={option} />
}

function OptionEditor({ option }: { option: PlanOption }) {
  const navigate = useNavigate()
  const [name, setName] = useState(option.name)
  const [rows, setRows] = useState(() => rowsFromItems(option.items))
  const save = useSaveOption(option.id)
  const duplicate = useDuplicateOption()
  const remove = useDeleteOption()
  const back = () => navigate({ to: '/piano' })

  const totals = sumMacros(rows.map(rowMacros))
  // An empty option is allowed while building the plan.
  const valid = name.trim() && (rows.length === 0 || rowsValid(rows))

  return (
    <section className="space-y-5">
      <Link to="/piano" className="text-sm text-neutral-500">
        ← Piano · {SLOT_LABELS[option.mealSlot]}
      </Link>
      <Field label="Nome opzione">
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </Field>

      <div className="rounded-2xl bg-neutral-50 p-4">
        <Macros {...totals} />
      </div>

      <ItemsEditor rows={rows} onChange={setRows} />

      <Prep text={option.prep} />

      {save.error && <p className="text-sm text-red-600">{save.error.message}</p>}
      <Button
        className="w-full"
        disabled={!valid || save.isPending}
        onClick={() => save.mutate({ name: name.trim(), items: rows.map((r) => ({ productId: r.productId, quantity: r.quantity! })) }, { onSuccess: back })}
      >
        Salva
      </Button>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          className="flex-1"
          disabled={duplicate.isPending}
          onClick={() =>
            duplicate.mutate(option.id, {
              onSuccess: (o) => navigate({ to: '/piano/$planId/opzioni/$optionId', params: { planId: String(o.planId), optionId: String(o.id) } }),
            })
          }
        >
          Duplica
        </Button>
        <Button
          variant="danger"
          className="flex-1"
          disabled={remove.isPending}
          onClick={() =>
            ask(`Eliminare "${option.name}"?`).then((ok) => {
              if (!ok) return
              back()
              remove.mutate(option.id)
            })
          }
        >
          Elimina
        </Button>
      </div>
    </section>
  )
}
