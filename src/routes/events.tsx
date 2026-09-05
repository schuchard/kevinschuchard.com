import { createFileRoute, redirect } from '@tanstack/react-router'

/** The Events page became Speaking. */
export const Route = createFileRoute('/events')({
  beforeLoad: () => {
    throw redirect({ to: '/speaking', statusCode: 301 })
  },
})
