import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/storico')({
  component: () => <h1 className="text-2xl font-bold">Storico</h1>,
})
