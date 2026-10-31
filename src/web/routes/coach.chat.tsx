import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button, TextArea } from '@/web/components/ui'
import { useChat, useClearChat, useSendMessage } from '@/web/lib/coach'

export const Route = createFileRoute('/coach/chat')({ component: ChatPage })

function ChatPage() {
  const router = useRouter()
  const { data } = useChat()
  const send = useSendMessage()
  const clear = useClearChat()
  const [text, setText] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const messages = data ?? []

  // Block body: recent browsers return a Promise from scrollIntoView, which must not become the effect's cleanup.
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, send.isPending])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const message = text.trim()
    if (!message) return
    send.mutate(message, { onSuccess: () => setText('') })
  }

  return (
    <section className="space-y-4">
      <header className="flex items-center justify-between">
        {/* Back to wherever the chat was opened from (it is reachable from every area). */}
        <button type="button" className="text-sm text-neutral-500" onClick={() => (history.length > 1 ? router.history.back() : router.navigate({ to: '/coach' }))}>
          ← Indietro
        </button>
        {messages.length > 0 && (
          <button type="button" className="text-sm text-neutral-400" onClick={() => confirm('Cancellare la conversazione?') && clear.mutate()}>
            Nuova chat
          </button>
        )}
      </header>

      {messages.length === 0 && !send.isPending && (
        <div className="space-y-2 rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-600">
          <p>Chiedi qualsiasi cosa su alimentazione e allenamento: il coach conosce profilo, piano, scheda e le ultime settimane.</p>
          <p className="text-neutral-400">Es. “Stasera sono a cena fuori, come sistemo la giornata?” · “Ho saltato la sessione di ieri, recupero?”</p>
        </div>
      )}

      <ul className="space-y-3">
        {messages.map((m) => (
          <li key={m.id} className={m.role === 'user' ? 'flex justify-end' : 'flex'}>
            <div
              className={
                m.role === 'user'
                  ? 'max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-sm bg-accent-600 px-3 py-2 text-sm text-white'
                  : 'max-w-[85%] space-y-2 whitespace-pre-line rounded-2xl rounded-bl-sm bg-neutral-100 px-3 py-2 text-sm'
              }
            >
              {m.content.replace(/\*\*(.+?)\*\*/g, '$1')}
              {m.proposalId && (
                <Link to="/coach/$id" params={{ id: String(m.proposalId) }} className="block font-medium text-accent-700">
                  Bozza da approvare →
                </Link>
              )}
            </div>
          </li>
        ))}
        {send.isPending && (
          <>
            <li className="flex justify-end">
              <div className="max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-sm bg-accent-600/70 px-3 py-2 text-sm text-white">{send.variables}</div>
            </li>
            <li className="animate-pulse text-sm text-neutral-400">Il coach sta scrivendo…</li>
          </>
        )}
      </ul>
      <div ref={end} />

      {send.error && <p className="text-sm text-red-600">{send.error.message}</p>}
      <form onSubmit={submit} className="sticky bottom-24 flex items-end gap-2 bg-white pt-2">
        <TextArea
          value={text}
          placeholder="Scrivi al coach…"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) submit(e)
          }}
        />
        <Button type="submit" className="shrink-0" disabled={send.isPending || !text.trim()}>
          Invia
        </Button>
      </form>
    </section>
  )
}
