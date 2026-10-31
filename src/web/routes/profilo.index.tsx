import { Link, createFileRoute } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { Button, Kicker } from '@/web/components/ui'
import { ACTIVITY, GOAL_LABELS, ageOn } from '@/shared/energy'
import { PLACE_LABELS, levelMinutes, type Place } from '@/shared/training'
import { todayISO } from '@/web/lib/diary'
import { EXPERIENCE_LABELS, useProfile, type ProfileSnapshot } from '@/web/lib/profile'

export const Route = createFileRoute('/profilo/')({ component: ProfileView })

// Read-only: what the app knows about you. Changes happen in "Modifica profilo".
function ProfileView() {
  const { data, isLoading } = useProfile()
  if (isLoading || !data) return <p className="text-sm text-neutral-500">Caricamento…</p>
  const p = data.profile

  return (
    <section className="space-y-6">
      <h1>Profilo</h1>
      <Targets snap={data} />
      {p && (
        <>
          <Card title="Chi sei">
            <Row label="Sesso" value={p.sex === 'm' ? 'Uomo' : 'Donna'} />
            <Row label="Età" value={`${ageOn(p.birthDate, todayISO())} anni`} />
            <Row label="Altezza" value={`${p.heightCm} cm`} />
            {data.weight && <Row label="Peso" value={`${data.weight.weightKg.toLocaleString('it-IT')} kg`} />}
            <Row label="Giornata tipo" value={ACTIVITY[p.activityLevel].label.split(' (')[0]!} />
          </Card>
          <Card title="Obiettivo">
            <Row label="Obiettivo" value={GOAL_LABELS[p.goal]} />
            {p.rateKgPerWeek != null && <Row label="Ritmo" value={`${p.rateKgPerWeek.toLocaleString('it-IT')} kg/settimana`} />}
            <Row label="Peso obiettivo" value={p.targetWeightKg != null ? `${p.targetWeightKg.toLocaleString('it-IT')} kg` : '—'} />
          </Card>
          <Card title="Alimentazione">
            <Row label="Non mangi" value={p.excludedFoods || '—'} />
            <Row label="Preferenze" value={p.foodPreferences || '—'} />
            {p.nutritionNotes && <Row label="Note" value={p.nutritionNotes} />}
          </Card>
          <Card title="Allenamento">
            <Row label="Esperienza" value={EXPERIENCE_LABELS[p.experience]} />
            <Row
              label="Tempo"
              value={`${p.trainingDaysPerWeek} giorni × ${p.sessionMinutes}' (corto ~${levelMinutes(p.sessionMinutes)[1]}', lungo ~${levelMinutes(p.sessionMinutes)[3]}')`}
            />
            <Row label="Dove" value={p.trainingPlaces.map((x) => PLACE_LABELS[x as Place]).join(', ') || '—'} />
            {(['casa', 'aperto'] as const)
              .filter((x) => p.trainingPlaces.includes(x))
              .map((x) => (
                <Row key={x} label={`Attrezzi · ${PLACE_LABELS[x]}`} value={p.equipmentByPlace[x]?.join(', ') || 'nessuno'} />
              ))}
            <Row label="Obiettivo" value={p.trainingNotes || '—'} />
            <Row label="Limitazioni" value={p.injuries || '—'} />
          </Card>
        </>
      )}
      <div className="space-y-2">
        <Link to="/profilo/modifica" className="block rounded-full bg-neutral-100 py-3.5 text-center text-sm font-bold tracking-wide uppercase">
          Modifica profilo
        </Link>
        <Link to="/benvenuto" className="block py-2 text-center text-sm font-semibold text-accent-700">
          Rifai la configurazione guidata
        </Link>
      </div>
    </section>
  )
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <Kicker>{title}</Kicker>
      <dl className="divide-y divide-neutral-200 rounded-2xl bg-neutral-50 px-4">{children}</dl>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-3 text-sm">
      <dt className="shrink-0 text-neutral-500">{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  )
}

function Targets({ snap }: { snap: ProfileSnapshot }) {
  const { targets, base, weight, profile, adjustment } = snap

  if (!profile)
    return (
      <Link to="/benvenuto" className="block rounded-2xl bg-accent-50 p-4 text-sm text-accent-800">
        Prima volta? <b>Fai la configurazione guidata</b>: 2 minuti per profilo, obiettivo e target →
      </Link>
    )
  if (!targets || !base || !weight)
    return (
      <p className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-600">
        Manca il peso: registralo in{' '}
        <Link to="/alimentazione" className="font-medium text-accent-700">
          Oggi
        </Link>{' '}
        per calcolare i target.
      </p>
    )

  const factor = ACTIVITY[profile.activityLevel].factor
  return (
    <div className="space-y-3 rounded-2xl bg-neutral-50 p-4">
      <div className="grid grid-cols-3 text-center">
        <Num label="Basale" value={targets.bmr} />
        <Num label="Fabbisogno" value={targets.tdee} />
        <Num label="Target" value={targets.kcalTarget} strong />
      </div>
      {adjustment.kcal !== 0 && (
        <p className="text-center text-xs text-neutral-500">
          Calcolato {base.kcalTarget} kcal, {adjustment.kcal > 0 ? '+' : ''}
          {adjustment.kcal} dalla revisione del coach
        </p>
      )}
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
            Fabbisogno = basale × {factor} (attività fuori dall'allenamento) = {targets.tdee} kcal. Nei giorni di allenamento si aggiunge la
            stima della sessione.
          </li>
          <li>
            {targets.dailyDelta === 0
              ? 'Obiettivo mantenimento: nessun deficit o surplus.'
              : `${targets.dailyDelta < 0 ? 'Deficit' : 'Surplus'} di ${Math.abs(targets.dailyDelta)} kcal/giorno ≈ ${targets.rateKgPerWeek.toLocaleString('it-IT')} kg a settimana (7700 kcal per kg).`}
          </li>
          <li>Proteine in g per kg di peso secondo l'obiettivo, grassi almeno 0,8 g/kg o il 25% delle kcal, il resto carboidrati.</li>
          <li>Questo è il target usato in tutta l'app (Oggi, Piano, Coach) e si aggiorna da solo quando cambiano peso o profilo.</li>
          {adjustment.note && <li>{adjustment.note}.</li>}
        </ul>
      </details>
      {targets.warnings.map((w) => (
        <p key={w} className="text-sm text-amber-700">
          {w}
        </p>
      ))}
    </div>
  )
}

function Num({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div>
      <p className={strong ? 'font-display text-4xl leading-none font-extrabold text-accent-600' : 'font-display text-4xl leading-none font-extrabold'}>{value}</p>
      <p className="text-xs text-neutral-500">{label}</p>
    </div>
  )
}

