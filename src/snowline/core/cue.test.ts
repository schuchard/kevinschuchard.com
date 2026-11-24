import { describe, expect, it } from 'vitest'
import { afterRelease, cueOn, releaseWord, startCue, type CueState } from './cue'
import type { ReleaseGrade } from './ride'

/** Plays releases in order from a state, and says after each one whether the cue is on. */
function play(state: CueState, grades: ReleaseGrade[]): boolean[] {
  return grades.map((g) => {
    state = afterRelease(state, g)
    return cueOn(state)
  })
}

describe('the valley cue', () => {
  it('shows a new player the mark until their third perfect release', () => {
    const s = startCue(0)
    expect(cueOn(s)).toBe(true)
    expect(play(s, ['miss', 'perfect', 'good', 'perfect', 'miss', 'perfect', 'miss'])).toEqual([
      true,
      true,
      true,
      true,
      true,
      false,
      false,
    ])
  })

  it('comes back for a learned player after 5 misses in a row, until the next perfect', () => {
    const s = startCue(10)
    expect(cueOn(s)).toBe(false)
    expect(play(s, ['miss', 'miss', 'miss', 'miss', 'miss', 'miss', 'perfect', 'miss'])).toEqual([
      false,
      false,
      false,
      false,
      true,
      true,
      false,
      false,
    ])
  })

  it('does not let good releases end a run of misses: close but never perfect still gets help', () => {
    const s = startCue(10)
    const after = play(s, ['miss', 'miss', 'miss', 'good', 'miss', 'miss'])
    expect(after[after.length - 1]).toBe(true)
  })

  it('says which way to move a good or missed release, along the way the skier travels', () => {
    expect(releaseWord('good', -0.1)).toBe('Good  later →')
    expect(releaseWord('good', 0.1)).toBe('Good  ← earlier')
    expect(releaseWord('miss', -0.3)).toBe('Early  later →')
    expect(releaseWord('miss', 0.3)).toBe('Late  ← earlier')
    expect(releaseWord('perfect', 0.01)).toBeNull()
  })
})
