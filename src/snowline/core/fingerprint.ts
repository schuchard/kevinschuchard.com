// A fingerprint of how Snow Line plays: the tuning, the hills, and a ride
// played by a simple autopilot on the fixed clock. Any change to the physics,
// the grading, the terrain generator, or the clock changes it. The version
// test pins it to COURSE_VERSION, so a change to how the game plays cannot
// ship without a new version (which old ghosts and links depend on). A change
// to drawing, sound, or the camera does not change it. Pure.
import { courseSeed } from './ghost'
import { BOOST_TIME, FLOW, PHYSICS, RELEASE } from './ride'
import { STEP, advance, createSim, press } from './sim'
import { createTerrain } from './terrain'

/** A fixed course, not from the version, so only the rules move the fingerprint. */
const SEED = 20261123
/** The autopilot rides this long, in seconds. */
const RIDE_SECONDS = 240

/** FNV-1a, as hex. */
function hash(text: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

/** Numbers to 10 significant digits, so the text is stable. */
const round = (_: string, v: unknown) =>
  typeof v === 'number' && !Number.isInteger(v) ? Number(v.toPrecision(10)) : v

/**
 * Steps late for each release, in turn: every step from 0 to 19 (0 to 158 ms),
 * so some releases land near each edge of the perfect and good windows, and
 * a change to the grading changes the ride.
 */
const LATE = Array.from({ length: 20 }, (_, i) => i)

/**
 * A ride by an autopilot that holds on downhills and lets go a little after
 * the bottom, so releases of every grade, jumps, landings, and Flow happen.
 */
function autopilot() {
  const terrain = createTerrain(SEED)
  const sim = createSim(terrain, 0)
  const stepMs = STEP * 1000
  let held = false
  let late = 0
  let releases = 0
  for (let i = 1; i <= RIDE_SECONDS / STEP; i++) {
    const r = sim.ride.rider
    let hold: boolean
    if (sim.ride.status === 'ready') hold = true
    else if (!r.grounded) hold = r.vy < 0
    else if (terrain.slopeAt(r.x) < 0) hold = true
    else hold = held && late++ < LATE[releases % LATE.length]
    if (hold !== held) {
      press(sim, i * stepMs - stepMs / 2, hold)
      if (!hold) releases++
      late = 0
      held = hold
    }
    advance(sim, i * stepMs, (ride) => {
      ride.events.length = 0
    })
  }
  const ride = sim.ride
  return {
    rider: ride.rider,
    distance: ride.distance,
    perfect: ride.perfectReleases,
    clean: ride.cleanLandings,
    flows: ride.flows,
    longestJump: ride.longestJump,
    longestFlow: ride.longestFlow,
    releases,
  }
}

export function rulesFingerprint(): string {
  const terrain = createTerrain(SEED)
  const hills = Array.from({ length: 200 }, (_, i) => terrain.heightAt(i * 997))
  return hash(
    JSON.stringify(
      {
        PHYSICS,
        RELEASE,
        FLOW,
        BOOST_TIME,
        STEP,
        seed: courseSeed(new Date(2026, 10, 23), 1),
        hills,
        ride: autopilot(),
      },
      round
    )
  )
}
