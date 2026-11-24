import { describe, expect, it } from 'vitest'
import { courseFromCode, todaysCourse } from './course'
import { parseCourseCode } from './course-code'
import { courseSeed } from './ghost'
import { COURSE_VERSION } from './terrain'

const now = new Date(2026, 10, 23, 15, 30)
const v = COURSE_VERSION

describe('todaysCourse', () => {
  it('is the daily course, with the same seed as before codes existed', () => {
    const c = todaysCourse(now)
    expect(c).toMatchObject({
      code: `${v}-2026-11-23`,
      label: 'Nov 23',
      daily: true,
      changed: false,
    })
    expect(c.seed).toBe(courseSeed(now, v))
  })
})

describe('courseFromCode', () => {
  it('loads the course a link was made for, and keeps it after midnight', () => {
    const c = courseFromCode(`${v}-2026-11-20`, now)
    expect(c).toMatchObject({
      code: `${v}-2026-11-20`,
      label: 'Nov 20',
      daily: false,
      changed: false,
    })
    expect(c.seed).toBe(courseSeed(new Date(2026, 10, 20), v))
  })

  it('round-trips: the code of a course loads the same course', () => {
    const today = todaysCourse(now)
    expect(courseFromCode(today.code, now).seed).toBe(today.seed)
  })

  it('says when the link came from an older generator, and builds that date as it is now', () => {
    const c = courseFromCode(`${v - 1}-2026-11-20`, now)
    expect(c.changed).toBe(true)
    expect(c.code).toBe(`${v}-2026-11-20`)
    expect(c.seed).toBe(courseSeed(new Date(2026, 10, 20), v))
  })

  it('opens a link from a time zone a day ahead', () => {
    expect(courseFromCode(`${v}-2026-11-24`, now)).toMatchObject({ label: 'Nov 24', daily: false })
  })

  it('gives today instead for a bad code, a date that does not exist, or more than a day ahead', () => {
    for (const code of [
      undefined,
      'hello',
      `${v}-2026-02-30`,
      `${v}-2026-11-25`,
      `${v + 1}-2026-11-20`,
    ])
      expect(courseFromCode(code, now)).toMatchObject({ code: `${v}-2026-11-23`, daily: true })
  })
})

describe('parseCourseCode', () => {
  it('keeps a code of the right shape and drops anything else', () => {
    expect(parseCourseCode('6-2026-11-23')).toBe('6-2026-11-23')
    expect(parseCourseCode('6-2026-11-23x')).toBeUndefined()
    expect(parseCourseCode(42)).toBeUndefined()
  })
})
