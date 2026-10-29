import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/piano')({
  component: () => <h1 className="text-2xl font-bold">Piano</h1>,
})
