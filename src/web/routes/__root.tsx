import { Link, Outlet, createRootRoute, useNavigate, useRouterState } from '@tanstack/react-router'
import { useEffect, type ComponentType } from 'react'
import { ONBOARDING_SKIPPED, useProfile } from '@/web/lib/profile'
import { SECTION_HOME, rememberSection, sectionOf, type Section } from '@/web/lib/section'
import { IconChart, IconFridge, IconList, IconPlan, IconRuler, IconSparkle, IconTarget, IconToday, IconTrend, IconUser } from '@/web/components/icons'

type NavItem = { to: string; label: string; Icon: ComponentType<{ className?: string }>; exact?: boolean }

const NAV: Record<Section, NavItem[]> = {
  alimentazione: [
    { to: '/alimentazione', label: 'Oggi', Icon: IconToday, exact: true },
    { to: '/piano', label: 'Piano', Icon: IconPlan },
    { to: '/inventario', label: 'Frigo', Icon: IconFridge },
    { to: '/storico', label: 'Storico', Icon: IconChart },
  ],
  progressi: [
    { to: '/progressi', label: 'Andamento', Icon: IconTarget, exact: true },
    { to: '/progressi/misure', label: 'Misure', Icon: IconRuler },
    { to: '/coach', label: 'Coach', Icon: IconSparkle },
    { to: '/profilo', label: 'Profilo', Icon: IconUser },
  ],
  allenamento: [
    { to: '/allenamento', label: 'Oggi', Icon: IconToday, exact: true },
    { to: '/allenamento/schede', label: 'Schede', Icon: IconList },
    { to: '/allenamento/progressi', label: 'Statistiche', Icon: IconTrend },
  ],
}

// Left to right: what you eat, where you are heading, how you train.
const SECTIONS: { value: Section; label: string }[] = [
  { value: 'alimentazione', label: 'Alimentazione' },
  { value: 'progressi', label: 'Progressi' },
  { value: 'allenamento', label: 'Allenamento' },
]

function Layout() {
  const path = useRouterState({ select: (s) => s.location.pathname })
  const navigate = useNavigate()
  const section = sectionOf(path)
  const profile = useProfile()

  useEffect(() => rememberSection(section), [section])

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

  return (
    <div data-section={section} className="mx-auto flex min-h-dvh max-w-xl flex-col bg-white text-neutral-900">
      <header className="sticky top-0 z-20 bg-white/85 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur-md">
        <div className="flex rounded-full bg-neutral-100 p-1">
          {SECTIONS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              // Each tab wears its own area's color.
              data-section={value}
              onClick={() => navigate({ to: SECTION_HOME[value] })}
              className={
                value === section
                  ? 'flex-1 rounded-full bg-accent-600 py-2.5 text-[11px] font-bold tracking-wide text-white uppercase'
                  : 'flex-1 rounded-full py-2.5 text-[11px] font-semibold tracking-wide text-neutral-500 uppercase'
              }
            >
              {label}
            </button>
          ))}
        </div>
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
