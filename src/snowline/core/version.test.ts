import { describe, expect, it } from 'vitest'
import { rulesFingerprint } from './fingerprint'
import { COURSE_VERSION } from './terrain'

/**
 * The rules fingerprint for each course version. When this test fails, the
 * way the game plays has changed: the hills, the physics, the grading, or the
 * clock. Old ghosts and links no longer match, so raise COURSE_VERSION by 1
 * in terrain.ts and add a line here with the new version and fingerprint.
 * Never change an old line.
 */
const PINNED: Record<number, string> = {
  10: 'cb58ad48',
  11: 'd3d6f411',
}

describe('course version', () => {
  it('changes when the rules change', () => {
    expect({ version: COURSE_VERSION, fingerprint: rulesFingerprint() }).toEqual({
      version: COURSE_VERSION,
      fingerprint: PINNED[COURSE_VERSION],
    })
  })
})
