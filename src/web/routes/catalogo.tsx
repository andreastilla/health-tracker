import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/catalogo')({
  component: () => <h1 className="text-2xl font-bold">Catalogo</h1>,
})
