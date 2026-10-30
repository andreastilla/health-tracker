import { useState, type FormEvent } from 'react'
import { parseDecimal } from '@/web/lib/num'
import type { PlanInput, PlanSummary } from '@/web/lib/plans'
import { Button, Field, Input } from './ui'

const NUMS = ['kcalTarget', 'trainingKcalDelta', 'proteinTarget', 'carbsTarget', 'fatTarget'] as const

export function PlanForm({
  initial,
  onSubmit,
  onCancel,
  submitting,
  error,
}: {
  initial?: PlanSummary
  onSubmit: (input: PlanInput) => void
  onCancel?: () => void
  submitting?: boolean
  error?: string | null
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [n, setN] = useState<Record<(typeof NUMS)[number], string>>(() => {
    const s = (v: number | null | undefined) => (v === null || v === undefined ? '' : String(v))
    return {
      kcalTarget: s(initial?.kcalTarget),
      trainingKcalDelta: s(initial?.trainingKcalDelta ?? 0),
      proteinTarget: s(initial?.proteinTarget),
      carbsTarget: s(initial?.carbsTarget),
      fatTarget: s(initial?.fatTarget),
    }
  })
  const num = (k: (typeof NUMS)[number], required = false) => (
    <Input inputMode="decimal" required={required} value={n[k]} onChange={(e) => setN((p) => ({ ...p, [k]: e.target.value }))} />
  )

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const kcalTarget = parseDecimal(n.kcalTarget)
    if (!kcalTarget) return
    onSubmit({
      name,
      kcalTarget,
      trainingKcalDelta: parseDecimal(n.trainingKcalDelta) ?? 0,
      proteinTarget: parseDecimal(n.proteinTarget),
      carbsTarget: parseDecimal(n.carbsTarget),
      fatTarget: parseDecimal(n.fatTarget),
    })
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Nome">
        <Input required value={name} placeholder="es. Dieta autunno" onChange={(e) => setName(e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Target" hint="kcal">
          {num('kcalTarget', true)}
        </Field>
        <Field label="Allenamento" hint="+kcal">
          {num('trainingKcalDelta')}
        </Field>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Proteine" hint="g">
          {num('proteinTarget')}
        </Field>
        <Field label="Carboidrati" hint="g">
          {num('carbsTarget')}
        </Field>
        <Field label="Grassi" hint="g">
          {num('fatTarget')}
        </Field>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Annulla
          </Button>
        )}
        <Button type="submit" className="flex-1" disabled={submitting}>
          Salva
        </Button>
      </div>
    </form>
  )
}
