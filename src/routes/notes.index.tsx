import { createFileRoute, redirect } from '@tanstack/react-router'

/** Notes are retired. The Notes page was public, so it redirects to the writing. */
export const Route = createFileRoute('/notes/')({
  beforeLoad: () => {
    throw redirect({ to: '/blog', statusCode: 301 })
  },
})
