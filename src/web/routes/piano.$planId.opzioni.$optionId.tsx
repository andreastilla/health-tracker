import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { ProductPicker } from '@/web/components/ProductPicker'
import { QuantityInput } from '@/web/components/QuantityInput'
import { Button, Field, Input, Macros } from '@/web/components/ui'
import { SLOT_LABELS, macrosFor, sumMacros, type Macros as MacroValues } from '@/shared/nutrition'
import { useDeleteOption, useDuplicateOption, usePlan, useSaveOption, type PlanOption } from '@/web/lib/plans'
import type { Measured } from '@/web/lib/stock'

export const Route = createFileRoute('/piano/$planId/opzioni/$optionId')({ component: OptionPage })

function OptionPage() {
  const { planId, optionId } = Route.useParams()
  const { data, isLoading } = usePlan(Number(planId))
  const option = data?.slots.flatMap((s) => s.options).find((o) => o.id === Number(optionId))

  if (isLoading) return <p className="text-sm text-neutral-500">Caricamento…</p>
  if (!option) return <p className="text-sm text-red-600">Opzione non trovata.</p>
  return <OptionEditor key={option.id} option={option} />
}

type Row = Measured & { key: number; productId: number; name: string; quantity: number | null; per100: MacroValues }

let nextKey = 0

function OptionEditor({ option }: { option: PlanOption }) {
  const navigate = useNavigate()
  const [name, setName] = useState(option.name)
  const [rows, setRows] = useState<Row[]>(() => option.items.map((i) => ({ ...i, key: nextKey++ })))
  const save = useSaveOption(option.id)
  const duplicate = useDuplicateOption()
  const remove = useDeleteOption()
  const back = () => navigate({ to: '/piano' })

  const totals = sumMacros(rows.map((r) => macrosFor(r.per100, r.quantity ?? 0)))
  const valid = name.trim() && rows.every((r) => r.quantity && r.quantity > 0)

  return (
    <section className="space-y-5">
      <Link to="/piano" className="text-sm text-neutral-500">
        ← Piano · {SLOT_LABELS[option.mealSlot]}
      </Link>
      <Field label="Nome opzione">
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </Field>

      <div className="rounded-lg bg-neutral-50 p-3">
        <Macros {...totals} />
      </div>

      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.key} className="space-y-2 rounded-lg border border-neutral-200 p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-medium">{r.name}</p>
                <Macros {...macrosFor(r.per100, r.quantity ?? 0)} />
              </div>
              <button
                type="button"
                className="text-sm text-red-600"
                onClick={() => setRows((all) => all.filter((x) => x.key !== r.key))}
              >
                Togli
              </button>
            </div>
            <QuantityInput
              product={r}
              initial={r.quantity ? { amount: r.quantity, unit: 'base' } : undefined}
              onChange={(q) => setRows((all) => all.map((x) => (x.key === r.key ? { ...x, quantity: q } : x)))}
            />
          </li>
        ))}
      </ul>

      <ProductPicker
        onPick={(p) =>
          setRows((all) => [
            ...all,
            {
              key: nextKey++,
              productId: p.id,
              name: p.name,
              baseUnit: p.baseUnit,
              packageSize: p.packageSize,
              pieceLabel: p.pieceLabel,
              pieceSize: p.pieceSize,
              per100: { kcal: p.kcal, protein: p.protein, carbs: p.carbs, fat: p.fat },
              quantity: p.pieceSize ?? 100,
            },
          ])
        }
      />

      {save.error && <p className="text-sm text-red-600">{save.error.message}</p>}
      <Button
        className="w-full"
        disabled={!valid || save.isPending}
        onClick={() =>
          save.mutate(
            { name: name.trim(), items: rows.map((r) => ({ productId: r.productId, quantity: r.quantity! })) },
            { onSuccess: back },
          )
        }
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
          onClick={() => confirm(`Eliminare "${option.name}"?`) && remove.mutate(option.id, { onSuccess: back })}
        >
          Elimina
        </Button>
      </div>
    </section>
  )
}
