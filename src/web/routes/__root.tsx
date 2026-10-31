import { Link, Outlet, createRootRoute, useNavigate, useRouterState } from '@tanstack/react-router'
import { useEffect, type ComponentType } from 'react'
import { ONBOARDING_SKIPPED, useProfile } from '@/web/lib/profile'
import { IconChart, IconDumbbell, IconFridge, IconList, IconMeal, IconPlan, IconSparkle, IconToday, IconTrend, IconUser } from '@/web/components/icons'

type Section = 'alimentazione' | 'allenamento'

const NAV: Record<Section, { to: string; label: string; Icon: ComponentType<{ className?: string }>; exact?: boolean }[]> = {
  alimentazione: [
    { to: '/', label: 'Oggi', Icon: IconToday, exact: true },
    { to: '/piano', label: 'Piano', Icon: IconPlan },
    { to: '/inventario', label: 'Frigo', Icon: IconFridge },
    { to: '/storico', label: 'Storico', Icon: IconChart },
  ],
  allenamento: [
    { to: '/allenamento', label: 'Oggi', Icon: IconToday, exact: true },
    { to: '/allenamento/schede', label: 'Schede', Icon: IconList },
    { to: '/allenamento/progressi', label: 'Progressi', Icon: IconTrend },
  ],
}

const SECTIONS: { value: Section; label: string; home: string; Icon: ComponentType<{ className?: string }> }[] = [
  { value: 'alimentazione', label: 'Alimentazione', home: '/', Icon: IconMeal },
  { value: 'allenamento', label: 'Allenamento', home: '/allenamento', Icon: IconDumbbell },
]

// Coach and profile belong to both areas: they keep the area you came from.
const SHARED = ['/coach', '/profilo']
const KEY = 'section'
let lastSection: Section = (() => {
  try {
    return localStorage.getItem(KEY) === 'allenamento' ? 'allenamento' : 'alimentazione'
  } catch {
    return 'alimentazione'
  }
})()

function sectionOf(path: string): Section {
  if (SHARED.some((p) => path === p || path.startsWith(`${p}/`))) return lastSection
  const s: Section = path === '/allenamento' || path.startsWith('/allenamento/') ? 'allenamento' : 'alimentazione'
  if (s !== lastSection) {
    lastSection = s
    try {
      localStorage.setItem(KEY, s)
    } catch {
      // Private mode: the area just is not remembered.
    }
  }
  return s
}

function Layout() {
  const path = useRouterState({ select: (s) => s.location.pathname })
  const navigate = useNavigate()
  const section = sectionOf(path)
  const profile = useProfile()

  // First run: no profile yet → guided setup, unless the user chose to skip it.
  useEffect(() => {
    if (!profile.data || profile.data.profile || path === '/benvenuto') return
    let skipped = false
    try {
      skipped = localStorage.getItem(ONBOARDING_SKIPPED) === '1'
    } catch {
      // Storage unavailable: offer the wizard.
    }
    if (!skipped) navigate({ to: '/benvenuto' })
  }, [profile.data, path, navigate])
  const isShared = (p: string) => path === p || path.startsWith(`${p}/`)

  return (
    <div data-section={section} className="mx-auto flex min-h-dvh max-w-xl flex-col bg-white text-neutral-900">
      <header className="sticky top-0 z-20 flex items-center gap-2 bg-white/85 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur-md">
        <div className="flex flex-1 rounded-full bg-neutral-100 p-1">
          {SECTIONS.map(({ value, label, home, Icon }) => (
            <button
              key={value}
              type="button"
              data-section={value}
              onClick={() => navigate({ to: home })}
              className={
                value === section && !SHARED.some(isShared)
                  ? 'flex flex-1 items-center justify-center gap-1.5 rounded-full bg-accent-600 py-2 text-[11px] font-bold tracking-wide text-white uppercase'
                  : value === section
                    ? 'flex flex-1 items-center justify-center gap-1.5 rounded-full bg-neutral-200 py-2 text-[11px] font-bold tracking-wide text-accent-700 uppercase'
                    : 'flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-[11px] font-semibold tracking-wide text-neutral-500 uppercase'
              }
            >
              <Icon className="hidden size-4 sm:block" />
              {label}
            </button>
          ))}
        </div>
        <Link
          to="/coach"
          aria-label="Coach"
          className="rounded-full p-2"
          activeProps={{ className: 'bg-accent-50 text-accent-700' }}
          inactiveProps={{ className: 'text-neutral-500' }}
        >
          <IconSparkle />
        </Link>
        <Link
          to="/profilo"
          aria-label="Profilo"
          className="rounded-full p-2"
          activeProps={{ className: 'bg-accent-50 text-accent-700' }}
          inactiveProps={{ className: 'text-neutral-500' }}
        >
          <IconUser />
        </Link>
      </header>

      <main className="flex-1 p-4 pb-28">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-neutral-100 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        <ul className="mx-auto flex max-w-xl">
          {NAV[section].map(({ to, label, Icon, exact }) => (
            <li key={to} className="flex-1">
              <Link
                to={to}
                className="flex flex-col items-center gap-1 pt-2.5 pb-2 text-[10px] font-semibold tracking-wider uppercase"
                activeProps={{ className: 'text-accent-600' }}
                inactiveProps={{ className: 'text-neutral-500' }}
                activeOptions={{ exact: exact ?? false }}
              >
                <Icon className="size-6" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

export const Route = createRootRoute({ component: Layout })
