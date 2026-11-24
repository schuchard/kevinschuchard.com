// The valley cue in Snow Line: a mark in the snow at the bottom of the valley,
// where the game wants you to let go. It helps people who need it and gets
// out of the way of people who have learned it. Pure, so tests can drive it.
import type { ReleaseGrade } from './ride'

export const CUE = {
  /** Perfect releases, ever, before the cue hides. */
  learnAfter: 3,
  /** Misses in a row that bring it back, until the next perfect release. */
  comeBackAfter: 5,
} as const

export type CueState = {
  /** Perfect releases ever, kept in this browser. */
  perfects: number
  /** Misses since the last perfect release, while the game is open. */
  missesInARow: number
  /** Brought back by a run of misses: on until the next perfect release. */
  help: boolean
}

/** The cue when the game opens, with the perfect releases this browser kept. */
export function startCue(perfects: number): CueState {
  return { perfects, missesInARow: 0, help: false }
}

/** Is the cue on? */
export function cueOn(s: CueState): boolean {
  return s.perfects < CUE.learnAfter || s.help
}

/** The cue after a graded release. */
export function afterRelease(s: CueState, grade: ReleaseGrade): CueState {
  if (grade === 'perfect') return { perfects: s.perfects + 1, missesInARow: 0, help: false }
  if (grade === 'good') return s
  const missesInARow = s.missesInARow + 1
  return { ...s, missesInARow, help: s.help || missesInARow >= CUE.comeBackAfter }
}

/**
 * The word over the skier for a good or missed release, with which way to
 * move it. The arrow runs the way the skier travels: ← let go earlier (before
 * this point), → later. A perfect release has its own word (null here).
 * `off` is from the release event: below 0 early, above 0 late.
 */
export function releaseWord(grade: ReleaseGrade, off: number): string | null {
  if (grade === 'perfect') return null
  const fix = off < 0 ? 'later →' : '← earlier'
  const lead = grade === 'good' ? 'Good' : off < 0 ? 'Early' : 'Late'
  return `${lead}  ${fix}`
}
