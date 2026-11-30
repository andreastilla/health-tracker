import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { Button, Loading } from '@/web/components/ui'
import { useCoachStatus, useImportProgram } from '@/web/lib/coach'
import { pdfText, type PdfText } from '@/web/lib/pdf'
import { t } from '@/web/lib/i18n'

const w = t.training.import

export const Route = createFileRoute('/allenamento/schede/importa')({ component: ImportPage })

// What the server takes (IMPORT_TEXT_MAX in server/coach/import.ts).
const MAX_TEXT = 40_000

type Read = { file: File; pdf: PdfText } | { file: File; error: string }

/*
  The trainer's program from a PDF: the file is read here, on the phone, and only its text goes to the
  coach, with an optional note. The coach copies it into a draft that asks "did I get it right?"
  (/coach/$id): approved, it becomes the active program.
*/
function ImportPage() {
  const status = useCoachStatus()
  const start = useImportProgram()
  const navigate = useNavigate()
  const input = useRef<HTMLInputElement>(null)
  const [reading, setReading] = useState(false)
  const [read, setRead] = useState<Read | null>(null)
  const [note, setNote] = useState('')

  const pick = async (file: File | undefined) => {
    if (!file) return
    setReading(true)
    try {
      const pdf = await pdfText(file)
      setRead(!pdf.text ? { file, error: w.scanned } : pdf.text.length > MAX_TEXT ? { file, error: w.tooLong } : { file, pdf })
    } catch {
      setRead({ file, error: w.notPdf })
    } finally {
      setReading(false)
      // The same file can be picked again after a change.
      if (input.current) input.current.value = ''
    }
  }
  const ok = read && 'pdf' in read ? read.pdf : null
  const coachOff = status.data && !status.data.enabled

  return (
    <section className="space-y-3">
      <header className="flex items-center justify-between gap-3">
        <h1 className="truncate">{w.title}</h1>
        <Link to="/allenamento/schede" className="shrink-0 rounded-full bg-neutral-100 px-4 py-2 text-xs font-bold tracking-wide uppercase">
          {w.back}
        </Link>
      </header>
      <input ref={input} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => void pick(e.target.files?.[0])} />

      {coachOff && <p className="rounded-2xl bg-amber-500/10 px-4 py-3 text-sm text-amber-600">{w.coachOff}</p>}

      {reading ? (
        <Loading size="sm" />
      ) : !read ? (
        <div className="space-y-3 rounded-3xl bg-neutral-50 p-5">
          <p className="text-[11px] font-bold tracking-wider text-accent-600 uppercase">{w.cardKicker}</p>
          <p className="font-display text-2xl leading-tight font-extrabold uppercase">{w.cardTitle}</p>
          <p className="text-sm text-neutral-600">{w.cardText}</p>
          <Button variant="secondary" className="flex w-full items-center justify-center gap-2" disabled={!!coachOff} onClick={() => input.current?.click()}>
            <PdfIcon />
            {w.choose}
          </Button>
        </div>
      ) : (
        <div className="space-y-3 rounded-3xl bg-neutral-50 p-5">
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-red-600/15 text-xs font-extrabold text-red-600">PDF</span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{read.file.name}</p>
              {ok && (
                <p className="text-xs text-neutral-500">
                  {w.pages(ok.pages)} · {w.lines(ok.text.split('\n').filter(Boolean).length)}
                </p>
              )}
            </div>
            <button type="button" className="hit shrink-0 text-xs font-semibold text-accent-700" onClick={() => input.current?.click()}>
              {w.change}
            </button>
          </div>

          {ok ? (
            <>
              <div>
                <p className="mb-1 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">{w.readText}</p>
                <pre className="max-h-56 overflow-y-auto rounded-2xl bg-neutral-100 p-3 font-sans text-xs leading-relaxed whitespace-pre-wrap text-neutral-700">
                  {ok.text}
                </pre>
              </div>
              <p className="text-xs text-neutral-500">{w.stays}</p>
              <label className="block space-y-1">
                <span className="block text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">{w.note}</span>
                <input
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-base text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-accent-600"
                  value={note}
                  maxLength={1000}
                  placeholder={w.notePlaceholder}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
              {start.error && <p className="text-sm text-red-600">{start.error.message}</p>}
              <Button
                className="w-full"
                disabled={start.isPending || !!coachOff}
                onClick={() =>
                  start.mutate(
                    { text: ok.text, note: note.trim() || null },
                    { onSuccess: (p) => void navigate({ to: '/coach/$id', params: { id: String(p.id) } }) },
                  )
                }
              >
                {w.convert}
              </Button>
            </>
          ) : (
            <p className="rounded-2xl bg-amber-500/10 px-4 py-3 text-sm text-amber-600">{'error' in read && read.error}</p>
          )}
        </div>
      )}
    </section>
  )
}

function PdfIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5M12 18v-6M9 15l3 3 3-3" />
    </svg>
  )
}
