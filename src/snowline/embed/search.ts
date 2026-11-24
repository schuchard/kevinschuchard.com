// Snow Line's part of the home page address: `play` opens the game, and
// `course` picks a shared course ("6-2026-11-23"). The routes call these, so
// the address rules live with the game.
import { parseCourseCode } from '../core/course-code'

export type SnowLineSearch = { play?: true; course?: string }

/** Reads `play` and `course` from the home page's search params. */
export function parseSnowLineSearch(search: Record<string, unknown>): SnowLineSearch {
  return {
    play: search.play === true || search.play === 'true' || search.play === 1 ? true : undefined,
    course: parseCourseCode(search.course),
  }
}

/** Reads `course` from /play-snowline's search params. */
export function parsePlaySearch(search: Record<string, unknown>): { course?: string } {
  return { course: parseCourseCode(search.course) }
}
