import { createFileRoute, redirect } from '@tanstack/react-router'
import { parsePlaySearch } from '@/snowline'

/**
 * Snow Line, the game on the home page, has its own address so analytics can
 * count it as a page. Opening the game only masks the URL as /play-snowline (no
 * navigation); a direct visit or a reload lands here and opens the game.
 */
export const Route = createFileRoute('/play-snowline')({
  // `course` is a shared course, "6-2026-11-23"; it goes along to the game.
  validateSearch: parsePlaySearch,
  beforeLoad: ({ search }) => {
    throw redirect({
      to: '/',
      search: { play: true, course: search.course },
      // In the browser (a link in the site, such as a Project row), keep
      // /play-snowline in the address through the redirect, so it counts as
      // one page view, not three. Not on the server: a masked HTTP redirect
      // would point back here and loop.
      mask:
        typeof document === 'undefined'
          ? undefined
          : { to: '/play-snowline', search: { course: search.course } },
    })
  },
})
