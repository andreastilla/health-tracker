import { Link, createFileRoute } from '@tanstack/react-router'
import { useActivateProgram, usePrograms } from '@/web/lib/training'

export const Route = createFileRoute('/allenamento/schede/')({ component: Programs })

function Programs() {
  const { data, isLoading } = usePrograms()
  const activate = useActivateProgram()

  return (
    <section className="space-y-4">
      <Link to="/allenamento" className="text-sm text-neutral-500">
        ← Allenamento
      </Link>
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Schede</h1>
        <Link to="/allenamento/schede/$id" params={{ id: 'nuova' }} className="rounded-lg bg-green-600 px-3 py-2 text-sm font-medium text-white">
          + Nuova
        </Link>
      </header>
      {isLoading ? (
        <p className="text-sm text-neutral-500">Caricamento…</p>
      ) : !data?.length ? (
        <p className="text-sm text-neutral-500">Nessuna scheda. Creala a mano o fattela proporre dal Coach.</p>
      ) : (
        <ul className="divide-y divide-neutral-100">
          {data.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-2 py-3">
              <Link to="/allenamento/schede/$id" params={{ id: String(p.id) }} className="min-w-0">
                <p className="truncate font-medium">{p.name}</p>
                <p className="text-xs text-neutral-500">
                  {[p.goal, p.weeks && `${p.weeks} settimane`, p.source === 'ai' && 'dal Coach'].filter(Boolean).join(' · ') || 'Scheda'}
                </p>
              </Link>
              {p.isActive ? (
                <span className="shrink-0 text-sm font-medium text-green-700">Attiva</span>
              ) : (
                <button type="button" className="shrink-0 text-sm text-green-700" disabled={activate.isPending} onClick={() => activate.mutate(p.id)}>
                  Attiva
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
