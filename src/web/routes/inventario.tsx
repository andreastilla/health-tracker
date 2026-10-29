import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/inventario')({
  component: () => <h1 className="text-2xl font-bold">Inventario</h1>,
})
