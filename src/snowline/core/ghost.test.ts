import { describe, expect, it } from 'vitest'
import {
  GHOSTS_KEPT,
  courseSeed,
  finishRecording,
  ghostAt,
  keepGhost,
  parseGhost,
  parseGhosts,
  playGhost,
  record,
  startRecording,
} from './ghost'
import { STEP, advance, createSim, press } from './sim'
import { createTerrain } from './terrain'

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

describe('a ghost replays your ride from its presses', () => {
  /** A ride on course 42 with a few holds, recorded, and where the rider was at some times. */
  function rideAndRecord() {
    const sim = createSim(createTerrain(42), 0)
    const rec = startRecording(42)
    const seen: { time: number; x: number; y: number }[] = []
    const presses: [number, boolean][] = [
      [100, true],
      [1350, false],
      [1700, true],
      [2900, false],
      [3300, true],
      [4500, false],
    ]
    for (let now = 0; now <= 6000; now += 1000 / 60) {
      while (presses.length && presses[0][0] <= now) press(sim, ...presses.shift()!)
      advance(sim, now, (ride) => {
        record(rec, ride)
        if (ride.status === 'riding' && Math.round(ride.time / STEP) % 90 === 0) {
          seen.push({ time: ride.time, x: ride.rider.x, y: ride.rider.y })
        }
      })
    }
    return { ghost: finishRecording(rec, sim.ride), seen, end: { ...sim.ride.rider } }
  }

  it('is where the ride was at the same time', () => {
    const { ghost, seen } = rideAndRecord()
    const run = playGhost(ghost, createTerrain(42))
    expect(seen.length).toBeGreaterThan(5)
    for (const s of seen) {
      const p = ghostAt(run, s.time)!
      expect(p.x).toBeCloseTo(s.x, 6)
      expect(p.y).toBeCloseTo(s.y, 6)
      expect(p.done).toBe(false)
    }
  })

  it('stays where the ride ended, after its ride ended', () => {
    const { ghost, end } = rideAndRecord()
    const run = playGhost(ghost, createTerrain(42))
    const p = ghostAt(run, 60)!
    expect(p.done).toBe(true)
    expect(p.x).toBeCloseTo(end.x, 6)
    expect(p.y).toBeCloseTo(end.y, 6)
  })

  it('starts over when time goes back, for a new ride', () => {
    const { ghost, seen } = rideAndRecord()
    const run = playGhost(ghost, createTerrain(42))
    ghostAt(run, 5)
    const p = ghostAt(run, seen[1].time)!
    expect(p.x).toBeCloseTo(seen[1].x, 6)
  })
})

describe('parseGhost', () => {
  it('reads back what was stored', () => {
    const g = { seed: 3, distance: 12, presses: [0, 40, 95], steps: 300 }
    expect(parseGhost(JSON.parse(JSON.stringify(g)))).toEqual(g)
  })

  it('refuses anything malformed', () => {
    expect(parseGhost(null)).toBeNull()
    expect(parseGhost({ seed: '3', distance: 1, presses: [0], steps: 9 })).toBeNull()
    expect(parseGhost({ seed: 3, distance: 1, presses: ['a'], steps: 9 })).toBeNull()
    // Presses must go forward in time and stay inside the ride.
    expect(parseGhost({ seed: 3, distance: 1, presses: [0, 50, 20], steps: 90 })).toBeNull()
    expect(parseGhost({ seed: 3, distance: 1, presses: [0, 500], steps: 90 })).toBeNull()
    expect(parseGhost({ seed: 3, distance: 1, presses: [0.5], steps: 90 })).toBeNull()
  })

  it('drops a ghost in the old format, which kept positions', () => {
    expect(parseGhost({ seed: 3, distance: 12, x: [1, 2], y: [0, 1], angle: [0, 0.1] })).toBeNull()
  })
})

describe('ghosts per course', () => {
  const g = (seed: number, distance = 10) => ({ seed, distance, presses: [0], steps: 10 })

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
