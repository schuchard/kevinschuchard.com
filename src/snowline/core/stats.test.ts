import { describe, expect, it } from 'vitest'
import { createRide } from './ride'
import { formatDistance, runProperties, shareMessage } from './stats'
import { terrainFromPoints } from './terrain'

describe('formatDistance', () => {
  it('shows metres below 1 km', () => {
    expect(formatDistance(0)).toBe('0 m')
    expect(formatDistance(999.9)).toBe('999 m')
  })

  it('rolls over to km with fewer decimals as it grows', () => {
    expect(formatDistance(1000)).toBe('1.00 km')
    expect(formatDistance(1249)).toBe('1.24 km')
    expect(formatDistance(23_560)).toBe('23.5 km')
    expect(formatDistance(128_900)).toBe('128 km')
  })

  it('truncates, so it never shows more than was skied', () => {
    expect(formatDistance(9999)).toBe('9.99 km')
    expect(formatDistance(99_999)).toBe('99.9 km')
  })

  it('never gets wider than 7 characters before 1000 km', () => {
    for (const m of [999, 1000, 9999, 10_000, 99_999, 100_000, 999_999])
      expect(formatDistance(m).length).toBeLessThanOrEqual(7)
  })

  it('does not lose a hundredth to floating point', () => {
    // 1.15 * 100 is 114.99999999999999 in JS: math on km floats would show 1.14.
    expect(formatDistance(1150)).toBe('1.15 km')
    expect(formatDistance(2290)).toBe('2.29 km')
    expect(formatDistance(10_150)).toBe('10.1 km')
  })
})

describe('runProperties', () => {
  const ride = createRide(terrainFromPoints([{ x: 0, y: 0 }]))
  Object.assign(ride, {
    distance: 812.7,
    time: 41.6,
    longestJump: 33.9,
    longestFlow: 4.26,
    flows: 2,
    perfectReleases: 9,
    cleanLandings: 5,
  })

  it('reports the ride, and which records it set', () => {
    const p = runProperties(ride, {
      before: { distance: 700, jump: 40, flow: 3 },
      after: { distance: 812, jump: 40, flow: 4.3 },
      ended: 'restart',
      course: '6-2026-11-23',
      shared: true,
      sound: false,
    })
    expect(p).toMatchObject({
      distance_m: 812,
      duration_s: 42,
      longest_jump_m: 33,
      longest_flow_s: 4.3,
      flows: 2,
      perfect_releases: 9,
      clean_landings: 5,
      new_best_distance: true,
      new_best_jump: false,
      new_best_flow: true,
      best_distance_m: 812,
      ended: 'restart',
      course: '6-2026-11-23',
      shared: true,
    })
  })
})

describe('shareMessage', () => {
  it('lists the records, then invites a ride on the course', () => {
    expect(shareMessage({ distance: 25_380, jump: 96.4, flow: 7.42 }, 'Nov 23')).toBe(
      'My Snow Line stats: best run 25.3 km, longest jump 96 m, longest flow 7.4 s. Ride the Nov 23 course:'
    )
  })

  it('leaves out records at 0, and with none just invites', () => {
    expect(shareMessage({ distance: 640, jump: 0, flow: 0 }, 'Nov 23')).toBe(
      'My Snow Line stats: best run 640 m. Ride the Nov 23 course:'
    )
    expect(shareMessage({ distance: 0, jump: 0, flow: 0 }, 'Nov 23')).toBe(
      'Ride the Nov 23 course on Snow Line:'
    )
  })
})
