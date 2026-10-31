import { useRef, useState, type ReactNode } from 'react'

/*
  One-screen pages (no vertical scrolling): a title row and full-width cards you move between
  sideways, by tapping the tab strip or swiping. The height is the viewport minus the app's top
  bar, the main padding and the bottom nav (see __root.tsx: header ≈ safe-area + 3.5rem,
  main padding 1rem top / 7rem bottom), minus 2px against rounding.
*/
export function Screen({ title, action, children }: { title: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex h-[calc(100dvh-max(0.75rem,env(safe-area-inset-top))-11.5rem-2px)] min-h-[26rem] flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h1 className="truncate">{title}</h1>
        {action}
      </div>
      {children}
    </section>
  )
}

export type Page = { key: string; label: string; content: ReactNode }

// Up to `maxTabs` cards get a tab strip; more than that, ‹ › arrows with the current label.
export function Pager({ pages, maxTabs = 4 }: { pages: Page[]; maxTabs?: number }) {
  const track = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const go = (i: number) =>
    track.current?.scrollTo({
      left: i * track.current.clientWidth,
      behavior: 'smooth',
    })

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {pages.length > maxTabs ? (
        // Many cards (e.g. one per date): step through them instead of a crowded tab strip.
        <div className="flex items-center justify-between rounded-full bg-neutral-100 p-1">
          <button
            type="button"
            className="rounded-full px-4 py-1.5 text-lg text-neutral-500 disabled:opacity-30"
            disabled={active === 0}
            onClick={() => go(active - 1)}
            aria-label="Precedente"
          >
            ‹
          </button>
          <span className="text-[11px] font-bold tracking-wide text-accent-700 uppercase">
            {pages[active]?.label} · {active + 1}/{pages.length}
          </span>
          <button
            type="button"
            className="rounded-full px-4 py-1.5 text-lg text-neutral-500 disabled:opacity-30"
            disabled={active === pages.length - 1}
            onClick={() => go(active + 1)}
            aria-label="Successiva"
          >
            ›
          </button>
        </div>
      ) : (
        // Labels are never cut: tabs share the width when they fit, otherwise the strip scrolls
        // sideways and keeps the active one in view.
        <div className="no-scrollbar flex overflow-x-auto rounded-full bg-neutral-100 p-1">
          {pages.map((p, i) => (
            <button
              key={p.key}
              type="button"
              ref={i === active ? (el) => el?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) : undefined}
              onClick={() => go(i)}
              className={
                i === active
                  ? 'shrink-0 grow basis-auto rounded-full bg-accent-600 px-3 py-2 text-[11px] font-bold tracking-wide whitespace-nowrap text-white uppercase'
                  : 'shrink-0 grow basis-auto rounded-full px-3 py-2 text-[11px] font-semibold tracking-wide whitespace-nowrap text-neutral-500 uppercase'
              }
            >
              {p.label}
            </button>
          ))}
        </div>
      )}
      <div
        ref={track}
        onScroll={(e) => setActive(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}
        className="no-scrollbar -mx-4 flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
      >
        {pages.map((p) => (
          <div key={p.key} className="h-full w-full shrink-0 snap-center snap-always px-4">
            {/* Cards are designed to fit; scrolling inside is only a fallback for very small screens. */}
            <div className="no-scrollbar h-full overflow-y-auto">{p.content}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
