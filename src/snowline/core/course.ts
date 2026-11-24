// Courses in Snow Line: one a day, and a shareable code for each. The code is
// the generator version and the date, "6-2026-11-23". The hills come from the
// generator in code, so a change to it changes every course: a code from an
// older version still loads that date, but says the hills have changed. Pure,
// so tests can pin it.
import { COURSE_CODE } from './course-code'
import { courseSeed } from './ghost'
import { COURSE_VERSION } from './terrain'

export type Course = {
  seed: number
  /** The code for a link to this course: "6-2026-11-23". */
  code: string
  /** "Nov 23". */
  label: string
  /** Today's course, which moves on at midnight. A shared course stays put. */
  daily: boolean
  /** The link was made with an older generator: the hills are not the ones that were shared. */
  changed: boolean
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const pad = (n: number) => String(n).padStart(2, '0')

function make(date: Date, opts: { daily: boolean; changed: boolean }): Course {
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  return {
    seed: courseSeed(date, COURSE_VERSION),
    code: `${COURSE_VERSION}-${day}`,
    label: `${MONTHS[date.getMonth()]} ${date.getDate()}`,
    ...opts,
  }
}

/** Today's course, by the local date. */
export function todaysCourse(now: Date): Course {
  return make(now, { daily: true, changed: false })
}

/**
 * The course for a code from a link. A malformed code, a date that does not
 * exist, or a date more than a day ahead gives today's course instead. One day
 * ahead is allowed: a friend in a time zone ahead of yours may share their
 * today, which is still your tomorrow.
 */
export function courseFromCode(code: unknown, now: Date): Course {
  const m = typeof code === 'string' ? COURSE_CODE.exec(code) : null
  if (!m) return todaysCourse(now)
  const [version, year, month, day] = m.slice(1).map(Number)
  const date = new Date(year, month - 1, day)
  const real =
    date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  if (!real || date > tomorrow || version > COURSE_VERSION) return todaysCourse(now)
  // A shared course stays put, even when it is today's.
  return make(date, { daily: false, changed: version < COURSE_VERSION })
}
