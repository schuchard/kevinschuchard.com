import { createFileRoute, redirect } from '@tanstack/react-router'

/** Notes are retired. No Note was published, but any old link lands on the writing. */
export const Route = createFileRoute('/notes/$slug')({
  beforeLoad: () => {
    throw redirect({ to: '/blog', statusCode: 301 })
  },
})
