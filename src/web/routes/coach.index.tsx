import { createFileRoute, redirect } from '@tanstack/react-router'

// Reviews, new plans and new programs now live in the chat (quick actions + draft cards).
export const Route = createFileRoute('/coach/')({
  beforeLoad: () => {
    throw redirect({ to: '/coach/chat', replace: true })
  },
})
