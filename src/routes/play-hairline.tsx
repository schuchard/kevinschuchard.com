import { createFileRoute, redirect } from '@tanstack/react-router'
import { parsePlaySearch } from '@/hairline'

/**
 * Hairline, the game on the home page, has its own address so analytics can
 * count it as a page. Opening the game only masks the URL as /play-hairline (no
 * navigation); a direct visit or a reload lands here and opens the game.
 */
export const Route = createFileRoute('/play-hairline')({
  // `course` is a shared course, "6-2026-11-23"; it goes along to the game.
  validateSearch: parsePlaySearch,
  beforeLoad: ({ search }) => {
    throw redirect({ to: '/', search: { play: true, course: search.course } })
  },
})
