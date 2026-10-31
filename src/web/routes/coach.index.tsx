import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Button, Chips, TextArea } from '@/web/components/ui'
import { KIND_LABELS, STATUS_LABELS, useCoachBusy, useCoachStatus, useProposals, useRequestProposal, useReviewFacts, useStartReview, type ProposalKind } from '@/web/lib/coach'

export const Route = createFileRoute('/coach/')({ component: CoachHome })

const when = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

function CoachHome() {
  const status = useCoachStatus()
  const proposals = useProposals()

  return (
    <section className="space-y-5">
      <h1>Coach</h1>

      {status.data && !status.data.enabled && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Coach non configurato: manca REGOLO_API_KEY sul server.</p>
      )}
      {status.data && !status.data.hasTargets && (
        <p className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-600">
          Per lavorare il coach ha bisogno del tuo{' '}
          <Link to="/profilo" className="font-medium text-accent-700">
            profilo
          </Link>{' '}
          {status.data.hasProfile ? 'e di almeno una pesata (in Oggi).' : 'completo e di almeno una pesata.'}
        </p>
      )}

      {status.data?.enabled && status.data.hasTargets && (
        <>
          {status.data.proposalsLeftToday <= 3 && (
            <p className="text-xs text-amber-600">Proposte del coach rimaste oggi: {status.data.proposalsLeftToday}.</p>
          )}
          <p className="text-sm text-neutral-500">
            Il coach usa il tuo profilo, i target calcolati, il catalogo, lo storico e gli allenamenti. Propone una bozza: niente cambia finché non approvi.
          </p>
          <Link to="/coach/chat" className="block rounded-full bg-accent-600 py-4 text-center text-sm font-bold tracking-wide text-white uppercase">
            Chiedi al coach →
          </Link>
          <Review />
          <details className="space-y-3">
            <summary className="cursor-pointer py-1 text-sm font-medium text-neutral-600">Crea da zero</summary>
            <div className="space-y-3 pt-2">
              <Ask kind="piano_alimentare" placeholder="Richieste facoltative, es. pranzi da portare in ufficio, più legumi" />
              <Ask kind="scheda" placeholder="Richieste facoltative, es. preparare la 10 km, niente panca piana" />
            </div>
          </details>
        </>
      )}

      <div>
        <h2 className="mb-1 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">Proposte</h2>
        {!proposals.data?.length ? (
          <p className="text-sm text-neutral-500">Ancora nessuna proposta.</p>
        ) : (
          <ul className="divide-y divide-neutral-200">
            {proposals.data.map((p) => (
              <li key={p.id}>
                <Link to="/coach/$id" params={{ id: String(p.id) }} className="flex items-baseline justify-between gap-2 py-2.5 text-sm">
                  <span className="min-w-0">
                    <b className="font-medium">{KIND_LABELS[p.kind]}</b>
                    {p.origin === 'revisione' && <span className="text-neutral-500"> · revisione</span>}
                    <span className="block truncate text-xs text-neutral-400">{when.format(new Date(p.createdAt))}{p.request ? ` · ${p.request}` : ''}</span>
                  </span>
                  <span
                    className={
                      p.status === 'bozza' ? 'shrink-0 font-medium text-accent-700' : p.status === 'errore' ? 'shrink-0 text-red-600' : 'shrink-0 text-neutral-500'
                    }
                  >
                    {STATUS_LABELS[p.status]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function Ask({ kind, placeholder }: { kind: ProposalKind; placeholder: string }) {
  const [request, setRequest] = useState('')
  const ask = useRequestProposal()
  const busy = useCoachBusy()
  const navigate = useNavigate()
  return (
    <div className="space-y-2 rounded-2xl bg-neutral-50 p-4">
      <p className="font-semibold">{KIND_LABELS[kind]}</p>
      <TextArea value={request} placeholder={placeholder} onChange={(e) => setRequest(e.target.value)} />
      {ask.error && <p className="text-sm text-red-600">{ask.error.message}</p>}
      <Button
        className="w-full"
        disabled={ask.isPending || busy}
        onClick={() => ask.mutate({ kind, request: request.trim() || null }, { onSuccess: (p) => navigate({ to: '/coach/$id', params: { id: String(p.id) } }) })}
      >
        {busy ? 'Coach al lavoro…' : `Proponi ${kind === 'scheda' ? 'una scheda' : 'un piano'}`}
      </Button>
    </div>
  )
}

// Weekly check-in: the app's numbers first, then drafts from the coach.
function Review() {
  const { data: f } = useReviewFacts()
  const start = useStartReview()
  const [kinds, setKinds] = useState<string[]>(['piano_alimentare', 'scheda'])
  // Proposals started from this card: their progress is shown right here, not only in the list below.
  const [started, setStarted] = useState<number[]>([])
  const busy = useCoachBusy()
  const [request, setRequest] = useState('')
  if (!f) return null
  const w = f.lastWeek

  return (
    <div className="space-y-3 rounded-2xl bg-neutral-50 p-4">
      <p className="font-semibold">Revisione settimanale</p>
      <div className="grid grid-cols-3 gap-2 text-center text-sm">
        <div className="rounded-xl bg-neutral-100 p-3">
          <p className="font-display text-2xl leading-none font-extrabold">{f.weeklyChangeKg === null ? '—' : `${f.weeklyChangeKg > 0 ? '+' : ''}${f.weeklyChangeKg.toLocaleString('it-IT')} kg`}</p>
          <p className="text-xs text-neutral-500">
            peso / sett.{f.expectedWeeklyChangeKg !== null ? ` (atteso ${f.expectedWeeklyChangeKg > 0 ? '+' : ''}${f.expectedWeeklyChangeKg.toLocaleString('it-IT')})` : ''}
          </p>
        </div>
        <div className="rounded-xl bg-neutral-100 p-3">
          <p className="font-display text-2xl leading-none font-extrabold">{w.avgKcal === null ? '—' : Math.round(w.avgKcal)}</p>
          <p className="text-xs text-neutral-500">kcal medie · {w.loggedDays}/7 giorni</p>
        </div>
        <div className="rounded-xl bg-neutral-100 p-3">
          <p className="font-display text-2xl leading-none font-extrabold">
            {w.sessions}
            {f.plannedSessions !== null ? `/${f.plannedSessions}` : ''}
          </p>
          <p className="text-xs text-neutral-500">sessioni{w.km ? ` · ${w.km.toLocaleString('it-IT')} km` : ''}</p>
        </div>
      </div>
      {f.observedTdee !== null && <p className="text-xs text-neutral-500">Fabbisogno reale stimato dai tuoi dati: ~{f.observedTdee} kcal.</p>}
      <ul className="space-y-1 text-sm">
        {f.notes.map((n) => (
          <li key={n}>• {n}</li>
        ))}
      </ul>
      <Chips
        options={[
          { value: 'piano_alimentare', label: 'Rivedi il piano' },
          { value: 'scheda', label: 'Rivedi la scheda' },
        ]}
        value={kinds}
        onChange={setKinds}
        fill
      />
      <TextArea value={request} placeholder="Com'è andata? (facoltativo) es. a cena avevo sempre fame" onChange={(e) => setRequest(e.target.value)} />
      {start.error && <p className="text-sm text-red-600">{start.error.message}</p>}
      {started.length > 0 && <Started ids={started} />}
      <Button
        className="w-full"
        disabled={!kinds.length || start.isPending || busy}
        onClick={() =>
          start.mutate(
            { kinds: kinds as ProposalKind[], request: request.trim() || null },
            {
              onSuccess: (ps) => {
                setRequest('')
                setStarted(ps.map((p) => p.id))
              },
            },
          )
        }
      >
        {start.isPending ? 'Avvio…' : busy ? 'In preparazione…' : started.length ? 'Avvia di nuovo' : 'Avvia revisione'}
      </Button>
    </div>
  )
}

// Live status of the review just started (the proposals list polls while something is in progress).
function Started({ ids }: { ids: number[] }) {
  const { data } = useProposals()
  const rows = ids.map((id) => data?.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p)
  const working = rows.some((p) => p.status === 'in_corso')
  return (
    <ul className="space-y-1.5">
      {working && <li className="text-xs text-neutral-500">Ci vogliono 1–2 minuti: puoi anche lasciare la pagina.</li>}
      {rows.map((p) => (
        <li key={p.id}>
          <Link to="/coach/$id" params={{ id: String(p.id) }} className="flex items-center justify-between gap-2 rounded-xl bg-neutral-100 px-3 py-2.5 text-sm whitespace-nowrap">
            <span className="font-medium">{KIND_LABELS[p.kind]}</span>
            <span
              className={
                p.status === 'bozza' ? 'font-semibold text-accent-700' : p.status === 'errore' ? 'text-red-600' : 'animate-pulse text-neutral-500'
              }
            >
              {p.status === 'in_corso' ? 'In preparazione…' : p.status === 'bozza' ? 'Da approvare →' : STATUS_LABELS[p.status]}
            </span>
          </Link>
          {p.status === 'errore' && p.error && <p className="px-3 pt-1 text-xs text-red-600">{p.error}</p>}
        </li>
      ))}
    </ul>
  )
}
