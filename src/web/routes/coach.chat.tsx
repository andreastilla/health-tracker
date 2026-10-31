import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Sheet } from '@/web/components/Sheet'
import { Button, TextArea } from '@/web/components/ui'
import {
  KIND_LABELS,
  STATUS_LABELS,
  useChat,
  useChatAction,
  useClearChat,
  useCoachBusy,
  useCoachStatus,
  useProposals,
  useSendMessage,
  type ChatAction,
  type ChatMessage,
  type ReviewFacts,
} from '@/web/lib/coach'

export const Route = createFileRoute('/coach/chat')({ component: ChatPage })

// Things the coach can prepare, one tap away. What is typed in the box goes along as the request.
const ACTIONS: { action: ChatAction; label: string }[] = [
  { action: 'revisione', label: 'Revisione' },
  { action: 'piano_alimentare', label: 'Nuovo piano' },
  { action: 'scheda', label: 'Nuova scheda' },
]

const when = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

function ChatPage() {
  const router = useRouter()
  const { data } = useChat()
  const status = useCoachStatus()
  const send = useSendMessage()
  const act = useChatAction()
  const clear = useClearChat()
  const [text, setText] = useState('')
  const [history, setHistory] = useState(false)
  const coachBusy = useCoachBusy()
  const end = useRef<HTMLDivElement>(null)
  const messages = data ?? []
  // From the drafts themselves (both lists poll while something is running), never from a stale flag.
  const busy = messages.some((m) => m.proposal?.status === 'in_corso') || coachBusy
  const pending = send.isPending || act.isPending

  // Block body: recent browsers return a Promise from scrollIntoView, which must not become the effect's cleanup.
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, pending])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const message = text.trim()
    if (!message) return
    send.mutate(message, { onSuccess: () => setText('') })
  }
  const run = (action: ChatAction) => act.mutate({ action, request: text.trim() || null }, { onSuccess: () => setText('') })
  const error = send.error ?? act.error
  const ready = status.data?.enabled && status.data.hasTargets

  return (
    // Full height: messages grow in the middle, actions and input stay at the bottom above the bar.
    <section className="flex min-h-[calc(100dvh-max(0.75rem,env(safe-area-inset-top))-11.5rem)] flex-col gap-4">
      <header className="flex items-center justify-between gap-2">
        {/* Back to wherever the chat was opened from (it is reachable from every area). */}
        <button type="button" className="text-sm text-neutral-500" onClick={() => (window.history.length > 1 ? router.history.back() : router.navigate({ to: '/' }))}>
          ← Indietro
        </button>
        <div className="flex gap-2">
          <button type="button" className="rounded-full bg-neutral-100 px-3 py-1.5 text-xs font-bold tracking-wide uppercase" onClick={() => setHistory(true)}>
            Proposte
          </button>
          {messages.length > 0 && (
            <button
              type="button"
              className="rounded-full px-3 py-1.5 text-xs font-semibold text-neutral-500"
              onClick={() => confirm('Cancellare la conversazione?') && clear.mutate()}
            >
              Nuova chat
            </button>
          )}
        </div>
      </header>
      <h1>Coach</h1>

      {status.data && !ready && (
        <p className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-600">
          {!status.data.enabled ? (
            'Coach non configurato: manca REGOLO_API_KEY sul server.'
          ) : (
            <>
              Il coach ha bisogno del tuo{' '}
              <Link to="/profilo" className="font-semibold text-accent-700">
                profilo
              </Link>{' '}
              e di almeno una pesata.
            </>
          )}
        </p>
      )}

      {messages.length === 0 && !pending && ready && (
        <div className="space-y-2 rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-600">
          <p>Chiedimi qualsiasi cosa su alimentazione e allenamento: conosco il tuo profilo, il piano, la scheda e le ultime settimane.</p>
          <p>
            Con i pulsanti qui sotto preparo una <b>revisione settimanale</b>, un <b>nuovo piano</b> o una <b>nuova scheda</b>: se scrivi qualcosa prima, lo uso come
            richiesta. Niente cambia finché non approvi la bozza.
          </p>
        </div>
      )}

      <ul className="flex-1 space-y-3">
        {messages.map((m) => (
          <Message key={m.id} m={m} />
        ))}
        {send.isPending && (
          <>
            <li className="flex justify-end">
              <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-accent-600/70 px-3 py-2 text-sm whitespace-pre-line text-white">{send.variables}</div>
            </li>
            <li className="animate-pulse text-sm text-neutral-400">Il coach sta scrivendo…</li>
          </>
        )}
      </ul>
      <div ref={end} />

      {error && <p className="text-sm text-red-600">{error.message}</p>}
      <div className="sticky bottom-24 space-y-2 bg-white pt-2 pb-1">
        {ready && (
          <>
            <div className="grid grid-cols-3 gap-2">
              {ACTIONS.map((a) => (
                <button
                  key={a.action}
                  type="button"
                  disabled={busy || pending}
                  onClick={() => run(a.action)}
                  className="truncate rounded-full border border-accent-600 px-2 py-2 text-xs font-semibold text-accent-700 disabled:opacity-40"
                >
                  {a.label}
                </button>
              ))}
            </div>
            {busy && <p className="text-center text-xs text-neutral-500">Il coach sta preparando una bozza: 1–2 minuti.</p>}
          </>
        )}
        <form onSubmit={submit} className="flex items-end gap-2">
          <TextArea
            value={text}
            placeholder="Scrivi al coach…"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) submit(e)
            }}
          />
          <Button type="submit" className="shrink-0" disabled={pending || !text.trim()}>
            Invia
          </Button>
        </form>
      </div>

      {history && <ProposalsSheet onClose={() => setHistory(false)} />}
    </section>
  )
}

function Message({ m }: { m: ChatMessage }) {
  if (m.role === 'user')
    return (
      <li className="flex justify-end">
        <div
          className={
            m.kind === 'action'
              ? 'max-w-[85%] rounded-2xl rounded-br-sm border border-accent-600 px-3 py-2 text-sm font-semibold text-accent-700'
              : 'max-w-[85%] rounded-2xl rounded-br-sm bg-accent-600 px-3 py-2 text-sm whitespace-pre-line text-white'
          }
        >
          {m.content}
        </div>
      </li>
    )
  if (m.kind === 'review') return <ReviewCard facts={m.data as ReviewFacts} />
  if (m.kind === 'proposal' && m.proposal) return <ProposalCard p={m.proposal} />
  return (
    <li className="flex">
      <div className="max-w-[85%] space-y-2 rounded-2xl rounded-bl-sm bg-neutral-100 px-3 py-2 text-sm whitespace-pre-line">
        {m.content.replace(/\*\*(.+?)\*\*/g, '$1')}
        {/* Older messages linked their draft directly. */}
        {m.proposal && (
          <Link to="/coach/$id" params={{ id: String(m.proposal.id) }} className="block font-medium text-accent-700">
            Bozza da approvare →
          </Link>
        )}
      </div>
    </li>
  )
}

// A draft followed from "in preparazione" to "da approvare".
function ProposalCard({ p }: { p: NonNullable<ChatMessage['proposal']> }) {
  return (
    <li>
      <Link to="/coach/$id" params={{ id: String(p.id) }} className="flex items-center justify-between gap-3 rounded-2xl bg-neutral-50 px-4 py-3 text-sm ring-1 ring-neutral-200">
        <span className="font-semibold">
          {KIND_LABELS[p.kind]}
          {p.origin === 'revisione' && <span className="font-normal text-neutral-500"> · revisione</span>}
        </span>
        <span
          className={
            p.status === 'bozza'
              ? 'shrink-0 font-semibold text-accent-700'
              : p.status === 'errore'
                ? 'shrink-0 text-red-600'
                : p.status === 'in_corso'
                  ? 'shrink-0 animate-pulse text-neutral-500'
                  : 'shrink-0 text-neutral-500'
          }
        >
          {p.status === 'in_corso' ? 'In preparazione…' : p.status === 'bozza' ? 'Da approvare →' : STATUS_LABELS[p.status]}
        </span>
      </Link>
      {p.status === 'errore' && p.error && <p className="px-4 pt-1 text-xs text-red-600">{p.error}</p>}
    </li>
  )
}

// The numbers the app computed for the weekly review.
function ReviewCard({ facts: f }: { facts: ReviewFacts }) {
  const w = f.lastWeek
  const kg = (n: number) => `${n > 0 ? '+' : ''}${n.toLocaleString('it-IT')}`
  return (
    <li className="space-y-3 rounded-2xl bg-neutral-50 p-4 text-sm">
      <p className="text-[11px] font-bold tracking-wider text-accent-600 uppercase">I numeri della settimana</p>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-neutral-100 p-2.5">
          <p className="font-display text-2xl leading-none font-extrabold">{f.weeklyChangeKg === null ? '—' : `${kg(f.weeklyChangeKg)} kg`}</p>
          <p className="mt-1 text-[11px] text-neutral-500">
            peso/sett.{f.expectedWeeklyChangeKg !== null ? ` (atteso ${kg(f.expectedWeeklyChangeKg)})` : ''}
          </p>
        </div>
        <div className="rounded-xl bg-neutral-100 p-2.5">
          <p className="font-display text-2xl leading-none font-extrabold">{w.avgKcal === null ? '—' : Math.round(w.avgKcal)}</p>
          <p className="mt-1 text-[11px] text-neutral-500">kcal medie · {w.loggedDays}/7 gg</p>
        </div>
        <div className="rounded-xl bg-neutral-100 p-2.5">
          <p className="font-display text-2xl leading-none font-extrabold">
            {w.sessions}
            {f.plannedSessions !== null ? `/${f.plannedSessions}` : ''}
          </p>
          <p className="mt-1 text-[11px] text-neutral-500">sessioni{w.km ? ` · ${w.km.toLocaleString('it-IT')} km` : ''}</p>
        </div>
      </div>
      {f.observedTdee !== null && <p className="text-xs text-neutral-500">Fabbisogno reale stimato dai tuoi dati: ~{f.observedTdee} kcal.</p>}
      <ul className="space-y-1">
        {f.notes.map((n) => (
          <li key={n}>• {n}</li>
        ))}
      </ul>
    </li>
  )
}

// Every draft, newest first, without leaving the chat.
function ProposalsSheet({ onClose }: { onClose: () => void }) {
  const { data } = useProposals()
  return (
    <Sheet title="Proposte" onClose={onClose}>
      {!data?.length ? (
        <p>Ancora nessuna proposta.</p>
      ) : (
        <ul className="divide-y divide-neutral-200">
          {data.map((p) => (
            <li key={p.id}>
              <Link to="/coach/$id" params={{ id: String(p.id) }} className="flex items-baseline justify-between gap-2 py-2.5">
                <span className="min-w-0">
                  <b className="font-medium text-neutral-900">{KIND_LABELS[p.kind]}</b>
                  {p.origin === 'revisione' && <span> · revisione</span>}
                  <span className="block truncate text-xs text-neutral-400">
                    {when.format(new Date(p.createdAt))}
                    {p.request ? ` · ${p.request}` : ''}
                  </span>
                </span>
                <span className={p.status === 'bozza' ? 'shrink-0 font-semibold text-accent-700' : p.status === 'errore' ? 'shrink-0 text-red-600' : 'shrink-0'}>
                  {STATUS_LABELS[p.status]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  )
}
