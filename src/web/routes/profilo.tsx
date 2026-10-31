import { Link, createFileRoute } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { Button, Chips, Field, Input, Segmented, TextArea } from '@/web/components/ui'
import { ACTIVITY, ACTIVITY_LEVELS, DEFAULT_RATE, GOALS, GOAL_LABELS } from '@/shared/energy'
import { parseDecimal } from '@/web/lib/num'
import { EQUIPMENT, EXPERIENCE_LABELS, PLACES, useApplyTargets, useProfile, useSaveProfile, type ProfileInput, type ProfileSnapshot } from '@/web/lib/profile'

export const Route = createFileRoute('/profilo')({ component: ProfilePage })

function ProfilePage() {
  const { data, isLoading } = useProfile()
  // Owned here so the "saved" message survives the form remount after a save.
  const save = useSaveProfile()
  if (isLoading || !data) return <p className="text-sm text-neutral-500">Caricamento…</p>
  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-bold">Profilo</h1>
      <Targets snap={data} />
      <ProfileForm key={String(data.profile?.updatedAt)} snap={data} save={save} />
    </section>
  )
}

function Targets({ snap }: { snap: ProfileSnapshot }) {
  const apply = useApplyTargets()
  const { targets, weight, profile } = snap

  if (!profile) return <p className="rounded-lg bg-neutral-50 p-3 text-sm text-neutral-600">Compila il profilo per calcolare fabbisogno e target.</p>
  if (!targets || !weight)
    return (
      <p className="rounded-lg bg-neutral-50 p-3 text-sm text-neutral-600">
        Manca il peso: registralo in{' '}
        <Link to="/" className="font-medium text-accent-700">
          Oggi
        </Link>{' '}
        per calcolare i target.
      </p>
    )

  const factor = ACTIVITY[profile.activityLevel].factor
  return (
    <div className="space-y-3 rounded-lg bg-neutral-50 p-3">
      <div className="grid grid-cols-3 text-center">
        <Num label="Basale" value={targets.bmr} />
        <Num label="Fabbisogno" value={targets.tdee} />
        <Num label="Target" value={targets.kcalTarget} strong />
      </div>
      <p className="text-center text-sm">
        Proteine <b>{targets.protein} g</b> · Carboidrati <b>{targets.carbs} g</b> · Grassi <b>{targets.fat} g</b>
      </p>
      <details className="text-xs text-neutral-500">
        <summary className="cursor-pointer">Come è calcolato</summary>
        <ul className="mt-1 list-disc space-y-0.5 pl-4">
          <li>
            Peso {weight.weightKg.toLocaleString('it-IT')} kg (media 7 giorni al {weight.asOf}), {targets.age} anni.
          </li>
          <li>Basale con Mifflin-St Jeor: {targets.bmr} kcal.</li>
          <li>
            Fabbisogno = basale × {factor} (attività fuori dall'allenamento) = {targets.tdee} kcal. Nei giorni di allenamento si aggiunge il delta del
            piano.
          </li>
          <li>
            {targets.dailyDelta === 0
              ? 'Obiettivo mantenimento: nessun deficit o surplus.'
              : `${targets.dailyDelta < 0 ? 'Deficit' : 'Surplus'} di ${Math.abs(targets.dailyDelta)} kcal/giorno ≈ ${targets.rateKgPerWeek.toLocaleString('it-IT')} kg a settimana (7700 kcal per kg).`}
          </li>
          <li>Proteine in g per kg di peso secondo l'obiettivo, grassi almeno 0,8 g/kg o il 25% delle kcal, il resto carboidrati.</li>
        </ul>
      </details>
      {targets.warnings.map((w) => (
        <p key={w} className="text-sm text-amber-700">
          {w}
        </p>
      ))}
      {apply.isSuccess && <p className="text-sm text-accent-700">{apply.data.created ? 'Creato un piano con questi target.' : 'Target applicati al piano attivo.'}</p>}
      {apply.error && <p className="text-sm text-red-600">{apply.error.message}</p>}
      <Button className="w-full" variant="secondary" disabled={apply.isPending} onClick={() => apply.mutate()}>
        Applica al piano attivo
      </Button>
    </div>
  )
}

function Num({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div>
      <p className={strong ? 'text-2xl font-bold text-accent-700' : 'text-2xl font-bold'}>{value}</p>
      <p className="text-xs text-neutral-500">{label}</p>
    </div>
  )
}

const H = ({ children }: { children: string }) => <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-400">{children}</h2>

function ProfileForm({ snap, save }: { snap: ProfileSnapshot; save: ReturnType<typeof useSaveProfile> }) {
  const p = snap.profile
  const [f, setF] = useState({
    birthDate: p?.birthDate ?? '',
    sex: p?.sex ?? ('m' as const),
    heightCm: p ? String(p.heightCm) : '',
    activityLevel: p?.activityLevel ?? ('sedentario' as const),
    goal: p?.goal ?? ('mantenere' as const),
    rateKgPerWeek: p?.rateKgPerWeek != null ? String(p.rateKgPerWeek) : '',
    targetWeightKg: p?.targetWeightKg != null ? String(p.targetWeightKg) : '',
    excludedFoods: p?.excludedFoods ?? '',
    foodPreferences: p?.foodPreferences ?? '',
    nutritionNotes: p?.nutritionNotes ?? '',
    experience: p?.experience ?? ('principiante' as const),
    trainingDaysPerWeek: String(p?.trainingDaysPerWeek ?? 3),
    sessionMinutes: String(p?.sessionMinutes ?? 60),
    trainingPlaces: (p?.trainingPlaces ?? []) as string[],
    equipment: p?.equipment ?? [],
    injuries: p?.injuries ?? '',
    trainingNotes: p?.trainingNotes ?? '',
  })
  const [extra, setExtra] = useState('')
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((prev) => ({ ...prev, [k]: v }))
  const text = (k: 'birthDate' | 'heightCm' | 'rateKgPerWeek' | 'targetWeightKg' | 'trainingDaysPerWeek' | 'sessionMinutes') => ({
    value: f[k],
    onChange: (e: { target: { value: string } }) => set(k, e.target.value),
  })
  const area = (k: 'excludedFoods' | 'foodPreferences' | 'nutritionNotes' | 'injuries' | 'trainingNotes') => ({
    value: f[k],
    onChange: (e: { target: { value: string } }) => set(k, e.target.value),
  })
  const equipmentOptions = [...new Set([...EQUIPMENT, ...f.equipment])].map((e) => ({ value: e, label: e }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const heightCm = parseDecimal(f.heightCm)
    if (!f.birthDate || !heightCm) return
    save.mutate({
      ...f,
      heightCm,
      rateKgPerWeek: parseDecimal(f.rateKgPerWeek),
      targetWeightKg: parseDecimal(f.targetWeightKg),
      trainingDaysPerWeek: Number(f.trainingDaysPerWeek) || 0,
      sessionMinutes: Number(f.sessionMinutes) || 60,
      trainingPlaces: f.trainingPlaces as ProfileInput['trainingPlaces'],
    })
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="space-y-3">
        <H>Chi sei</H>
        <Segmented
          value={f.sex}
          options={[
            { value: 'm', label: 'Uomo' },
            { value: 'f', label: 'Donna' },
          ]}
          onChange={(v) => set('sex', v)}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Data di nascita">
            <Input type="date" required {...text('birthDate')} />
          </Field>
          <Field label="Altezza" hint="cm">
            <Input inputMode="decimal" required {...text('heightCm')} />
          </Field>
        </div>
        <Field label="Attività fuori dall'allenamento">
          <select
            className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2"
            value={f.activityLevel}
            onChange={(e) => set('activityLevel', e.target.value as typeof f.activityLevel)}
          >
            {ACTIVITY_LEVELS.map((a) => (
              <option key={a} value={a}>
                {ACTIVITY[a].label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="space-y-3">
        <H>Obiettivo</H>
        <Chips
          options={GOALS.map((g) => ({ value: g, label: GOAL_LABELS[g] }))}
          value={[f.goal]}
          onChange={(v) => {
            const next = v.find((g) => g !== f.goal)
            if (next) set('goal', next as typeof f.goal)
          }}
        />
        <div className="grid grid-cols-2 gap-3">
          {(f.goal === 'dimagrire' || f.goal === 'massa') && (
            <Field label="Ritmo" hint="kg/sett.">
              <Input inputMode="decimal" placeholder={String(DEFAULT_RATE[f.goal]).replace('.', ',')} {...text('rateKgPerWeek')} />
            </Field>
          )}
          <Field label="Peso obiettivo" hint="kg">
            <Input inputMode="decimal" {...text('targetWeightKg')} />
          </Field>
        </div>
      </div>

      <div className="space-y-3">
        <H>Alimentazione</H>
        <Field label="Cibi esclusi" hint="allergie, intolleranze, non graditi">
          <TextArea placeholder="es. lattosio, frutti di mare, coriandolo" {...area('excludedFoods')} />
        </Field>
        <Field label="Preferenze">
          <TextArea placeholder="es. colazione dolce, pranzo veloce, cucino la sera" {...area('foodPreferences')} />
        </Field>
        <Field label="Note">
          <TextArea {...area('nutritionNotes')} />
        </Field>
      </div>

      <div className="space-y-3">
        <H>Allenamento</H>
        <Segmented
          value={f.experience}
          options={(['principiante', 'intermedio', 'avanzato'] as const).map((x) => ({ value: x, label: EXPERIENCE_LABELS[x] }))}
          onChange={(v) => set('experience', v)}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Giorni a settimana">
            <Input inputMode="numeric" {...text('trainingDaysPerWeek')} />
          </Field>
          <Field label="Minuti a sessione">
            <Input inputMode="numeric" {...text('sessionMinutes')} />
          </Field>
        </div>
        <Field label="Dove">
          <Chips options={[...PLACES]} value={f.trainingPlaces} onChange={(v) => set('trainingPlaces', v)} />
        </Field>
        <Field label="Attrezzatura disponibile">
          <div className="space-y-2">
            <Chips options={equipmentOptions} value={f.equipment} onChange={(v) => set('equipment', v)} />
            <div className="flex gap-2">
              <Input placeholder="Altro attrezzo" value={extra} onChange={(e) => setExtra(e.target.value)} />
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  const v = extra.trim().toLowerCase()
                  if (v && !f.equipment.includes(v)) set('equipment', [...f.equipment, v])
                  setExtra('')
                }}
              >
                Aggiungi
              </Button>
            </div>
          </div>
        </Field>
        <Field label="Infortuni e limitazioni">
          <TextArea placeholder="es. spalla destra, niente salti" {...area('injuries')} />
        </Field>
        <Field label="Note">
          <TextArea placeholder="es. voglio preparare una 10 km a marzo" {...area('trainingNotes')} />
        </Field>
      </div>

      {save.error && <p className="text-sm text-red-600">{save.error.message}</p>}
      {save.isSuccess && <p className="text-sm text-accent-700">Profilo salvato.</p>}
      <Button type="submit" className="w-full" disabled={save.isPending}>
        Salva profilo
      </Button>
    </form>
  )
}
