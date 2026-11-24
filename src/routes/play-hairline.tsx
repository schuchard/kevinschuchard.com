import { createFileRoute, redirect } from '@tanstack/react-router'
import { parsePlaySearch } from '@/snowline'

/** Hairline became Snow Line. Old share links keep their course. */
export const Route = createFileRoute('/play-hairline')({
  validateSearch: parsePlaySearch,
  beforeLoad: ({ search }) => {
    throw redirect({ to: '/play-snowline', search: { course: search.course }, statusCode: 301 })
  },
})
