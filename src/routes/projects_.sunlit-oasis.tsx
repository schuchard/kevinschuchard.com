import { createFileRoute, redirect } from '@tanstack/react-router'

/** Sunlit Oasis became Wildspire. */
export const Route = createFileRoute('/projects_/sunlit-oasis')({
  beforeLoad: () => {
    throw redirect({ to: '/projects/wildspire', statusCode: 301 })
  },
})
