import { createFileRoute, redirect } from '@tanstack/react-router'
import { SECTION_HOME, lastSection } from '@/web/lib/section'

// "/" is not a page: it reopens the area used last.
export const Route = createFileRoute('/')({
  beforeLoad: () => {
    throw redirect({ to: SECTION_HOME[lastSection()], replace: true })
  },
})
