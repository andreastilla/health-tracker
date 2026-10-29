import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/web/lib/api'

export const Route = createFileRoute('/')({ component: Today })

function Today() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: async () => (await api.health.$get()).json(),
  })

  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-bold">Oggi</h1>
      <p className="text-sm text-neutral-500">
        Server: {health.isLoading ? '…' : health.data?.db ? 'ok, DB connesso' : 'non raggiungibile'}
      </p>
    </section>
  )
}
