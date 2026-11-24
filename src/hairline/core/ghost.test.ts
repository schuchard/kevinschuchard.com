import { describe, expect, it } from 'vitest'
import {
  GHOSTS_KEPT,
  GHOST_RATE,
  courseSeed,
  finishRecording,
  ghostAt,
  keepGhost,
  parseGhost,
  parseGhosts,
  record,
  startRecording,
} from './ghost'

describe('courseSeed', () => {
  it('is the same all day and changes the next day', () => {
    const morning = courseSeed(new Date(2026, 10, 23, 0, 5))
    const night = courseSeed(new Date(2026, 10, 23, 23, 55))
    const tomorrow = courseSeed(new Date(2026, 10, 24, 0, 5))
    expect(morning).toBe(night)
    expect(tomorrow).not.toBe(morning)
    expect(courseSeed(new Date(2026, 10, 23, 0, 5), 2)).not.toBe(morning)
  })
})

describe('recording and playback', () => {
  /** A ride along y = 0 at 100 units/s, recorded every frame for `seconds`. */
  function ride(seconds: number) {
    const rec = startRecording(7)
    for (let frame = 0; frame <= seconds * 60; frame++) {
      const t = frame / 60
      record(rec, t, { x: 100 * t, y: 0, angle: 0 }, (100 * t) / 10)
    }
    return finishRecording(rec)
  }

  it('samples at a fixed rate whatever the frame rate', () => {
    const g = ride(2)
    expect(g.x.length).toBe(2 * GHOST_RATE + 1)
    expect(g.seed).toBe(7)
    expect(g.distance).toBeCloseTo(20)
  })

  it('plays back between samples', () => {
    const g = ride(2)
    const p = ghostAt(g, 1.025)!
    expect(p.x).toBeCloseTo(102.5, 0)
    expect(p.done).toBe(false)
  })

  it('stays at the end after its ride ended', () => {
    const g = ride(2)
    const p = ghostAt(g, 30)!
    expect(p.x).toBeCloseTo(200, 0)
    expect(p.done).toBe(true)
  })

  it('turns the short way round', () => {
    const g = { seed: 1, distance: 0, x: [0, 0], y: [0, 0], angle: [3, -3] }
    const p = ghostAt(g, 0.5 / GHOST_RATE)!
    expect(Math.abs(p.angle)).toBeGreaterThan(3)
  })

  it('has nothing to play with no samples', () => {
    expect(ghostAt({ seed: 1, distance: 0, x: [], y: [], angle: [] }, 1)).toBeNull()
  })
})

describe('parseGhost', () => {
  it('reads back what was stored', () => {
    const g = { seed: 3, distance: 12, x: [1, 2], y: [0, 1], angle: [0, 0.1] }
    expect(parseGhost(JSON.parse(JSON.stringify(g)))).toEqual(g)
  })

  it('refuses anything malformed', () => {
    expect(parseGhost(null)).toBeNull()
    expect(parseGhost({ seed: 3, distance: 1, x: [1], y: [], angle: [] })).toBeNull()
    expect(parseGhost({ seed: '3', distance: 1, x: [], y: [], angle: [] })).toBeNull()
    expect(parseGhost({ seed: 3, distance: 1, x: ['a'], y: [1], angle: [1] })).toBeNull()
  })
})

describe('ghosts per course', () => {
  const g = (seed: number, distance = 10) => ({ seed, distance, x: [0], y: [0], angle: [0] })

  it('reads the older single-ghost format, and drops anything malformed', () => {
    expect(parseGhosts(g(1))).toEqual([g(1)])
    expect(parseGhosts([g(1), { seed: 'x' }, g(2)])).toEqual([g(1), g(2)])
    expect(parseGhosts(null)).toEqual([])
  })

  it('keeps one ghost per course, newest first, and only the last few courses', () => {
    let list = [g(1), g(2)]
    list = keepGhost(list, g(2, 50))
    expect(list).toEqual([g(2, 50), g(1)])
    for (let s = 3; s < 3 + GHOSTS_KEPT; s++) list = keepGhost(list, g(s))
    expect(list).toHaveLength(GHOSTS_KEPT)
    expect(list.some((x) => x.seed === 1)).toBe(false)
  })
})
