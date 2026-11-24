// Stats for Snow Line: how a distance reads in the bar, and what one ride
// reports to analytics. Pure, so tests can pin it.
import type { Ride } from './ride'

/**
 * A distance for the bar: metres up to 1 km, then kilometres with fewer
 * decimals as it grows ("640 m", "1.24 km", "23.5 km", "128 km"). Truncated,
 * not rounded, so the shown value never runs ahead of the ride.
 */
export function formatDistance(metres: number): string {
  const m = Math.max(0, Math.floor(metres))
  if (m < 1000) return `${m} m`
  if (m < 10_000) return `${(Math.floor(m / 10) / 100).toFixed(2)} km`
  if (m < 100_000) return `${(Math.floor(m / 100) / 10).toFixed(1)} km`
  return `${Math.floor(m / 1000)} km`
}

/** The player's records in this browser: farthest run and jump in metres, longest Flow in seconds. */
export type Records = { distance: number; jump: number; flow: number }

/** How a ride ended: R (or Start over), Close, leaving the page, or stopped after no input. */
export type RideEnd = 'restart' | 'close' | 'leave' | 'idle'

/**
 * The properties of the `snowline_run` event, sent once when a ride ends.
 * Totals across all players (distance skied, runs) are sums of these in
 * PostHog; records are maxima.
 */
export function runProperties(
  ride: Ride,
  opts: {
    before: Records
    after: Records
    ended: RideEnd
    /** The course code ("6-2026-11-23"), and whether it came from a shared link. */
    course: string
    shared: boolean
    sound: boolean
  }
) {
  const { before, after } = opts
  return {
    distance_m: Math.floor(ride.distance),
    duration_s: Math.round(ride.time),
    longest_jump_m: Math.floor(ride.longestJump),
    longest_flow_s: Math.round(ride.longestFlow * 10) / 10,
    flows: ride.flows,
    perfect_releases: ride.perfectReleases,
    clean_landings: ride.cleanLandings,
    new_best_distance: after.distance > before.distance,
    new_best_jump: after.jump > before.jump,
    new_best_flow: after.flow > before.flow,
    best_distance_m: after.distance,
    best_jump_m: after.jump,
    best_flow_s: after.flow,
    ended: opts.ended,
    course: opts.course,
    shared: opts.shared,
    sound: opts.sound,
  }
}

/**
 * The text that goes with a shared course link: your records, then an
 * invitation to ride the course. Records at 0 are left out.
 * "My Snow Line stats: best run 25.3 km, longest jump 96 m, longest flow 7.4 s. Ride the Nov 23 course:"
 */
export function shareMessage(records: Records, courseLabel: string): string {
  const parts: string[] = []
  if (records.distance > 0) parts.push(`best run ${formatDistance(records.distance)}`)
  if (records.jump > 0) parts.push(`longest jump ${Math.floor(records.jump)} m`)
  if (records.flow > 0) parts.push(`longest flow ${records.flow.toFixed(1)} s`)
  const invite = `Ride the ${courseLabel} course:`
  return parts.length
    ? `My Snow Line stats: ${parts.join(', ')}. ${invite}`
    : `${invite.slice(0, -1)} on Snow Line:`
}
