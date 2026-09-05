import { createFileRoute, redirect } from '@tanstack/react-router'

/** The old site served its RSS feed at /feed.xml. */
export const Route = createFileRoute('/feed.xml')({
  beforeLoad: () => {
    throw redirect({ to: '/rss.xml', statusCode: 301 })
  },
})
