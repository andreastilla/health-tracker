import type { ReactNode } from 'react'

// Bottom sheet over the page (the page itself never scrolls).
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-30 flex items-end bg-black/60" onClick={onClose}>
      <div
        className="mx-auto max-h-[80dvh] w-full max-w-xl space-y-3 overflow-y-auto rounded-t-3xl bg-neutral-50 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-sm text-neutral-600"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-extrabold text-neutral-900 uppercase">{title}</h2>
          <button type="button" className="rounded-full bg-neutral-100 px-3 py-1.5 text-xs font-bold uppercase" onClick={onClose}>
            Chiudi
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
