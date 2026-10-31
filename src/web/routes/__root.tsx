import { Link, Outlet, createRootRoute } from '@tanstack/react-router'

const nav = [
  { to: '/', label: 'Oggi' },
  { to: '/piano', label: 'Piano' },
  { to: '/allenamento', label: 'Allena' },
  { to: '/inventario', label: 'Frigo' },
  { to: '/storico', label: 'Storico' },
  { to: '/profilo', label: 'Profilo' },
] as const

export const Route = createRootRoute({
  component: () => (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col bg-white text-neutral-900">
      <main className="flex-1 p-4 pb-24">
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 border-t border-neutral-200 bg-white pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto grid max-w-xl grid-cols-6 text-center text-[13px]">
          {nav.map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                className="block py-3"
                activeProps={{ className: 'font-semibold text-green-600' }}
                inactiveProps={{ className: 'text-neutral-500' }}
                activeOptions={{ exact: item.to === '/' }}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  ),
})
