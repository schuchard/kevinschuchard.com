// The ride on a fixed clock. Physics steps every STEP seconds of real time,
// whatever the frame rate: the frame only says how far time has gone. So the
// same presses at the same times give the same ride on a 30 Hz phone and a
// 120 Hz screen. The rider is drawn part-way between the last two steps, so
// motion stays smooth when a frame does not land on a step. Pure, so tests
// can drive it.
import { createInput, holdForStep, pushEdge, type InputTimeline } from './input'
import { createRide, stepRide, type Ride } from './ride'
import type { Terrain } from './terrain'

/** Seconds per physics step. */
export const STEP = 1 / 120
const STEP_MS = STEP * 1000
/**
 * The most time one frame catches up, in ms. After a longer gap (a tab in the
 * background, a long pause), the rest is skipped: the ride does not rush
 * through seconds of steps at once, and it never runs in slow motion.
 */
export const MAX_CATCH_UP = 250

export type RiderPose = { x: number; y: number; angle: number }

export type Sim = {
  ride: Ride
  input: InputTimeline
  /** When the clock started, in ms. */
  start: number
  /** Steps on the clock since it started, skipped ones too. Counted, so the steps stay on one grid. */
  ticks: number
  /** The rider before the last step. */
  before: RiderPose
  /** How far the last frame is past the last step, as a part of a step: 0 to 1. */
  alpha: number
}

const poseOf = (ride: Ride): RiderPose => ({
  x: ride.rider.x,
  y: ride.rider.y,
  angle: ride.rider.angle,
})

/**
 * A new ride on `terrain`, with its clock starting at `startMs`. Pass the
 * `input` of the last ride to keep a press that is still held.
 */
export function createSim(terrain: Terrain, startMs: number, input = createInput()): Sim {
  const ride = createRide(terrain)
  return { ride, input, start: startMs, ticks: 0, before: poseOf(ride), alpha: 0 }
}

/** Starts the clock again at `nowMs`: when play starts, after time the ride did not run. */
export function startClock(sim: Sim, nowMs: number): void {
  sim.start = nowMs
  sim.ticks = 0
}

/** A press (down) or a release, at time t in ms. */
export function press(sim: Sim, t: number, down: boolean): void {
  pushEdge(sim.input, t, down)
}

/** When the next step starts, in ms. */
const clock = (sim: Sim) => sim.start + sim.ticks * STEP_MS

/** Runs every step that has fully passed by `nowMs`. `onStep` runs after each one. */
export function advance(sim: Sim, nowMs: number, onStep?: (ride: Ride) => void): void {
  const behind = nowMs - MAX_CATCH_UP - clock(sim)
  if (behind > 0) sim.ticks += Math.ceil(behind / STEP_MS)
  while (clock(sim) + STEP_MS <= nowMs) {
    const hold = holdForStep(sim.input, clock(sim), STEP_MS)
    sim.before = poseOf(sim.ride)
    stepRide(sim.ride, { hold }, STEP)
    sim.ticks++
    onStep?.(sim.ride)
  }
  sim.alpha = Math.min(1, Math.max(0, (nowMs - clock(sim)) / STEP_MS))
}

/** Where to draw the rider now: part-way from the step before to the last step. */
export function pose(sim: Sim): RiderPose {
  const a = sim.before
  const b = sim.ride.rider
  const t = sim.alpha
  // Turn the short way round between two angles.
  let turn = b.angle - a.angle
  turn -= Math.PI * 2 * Math.round(turn / (Math.PI * 2))
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle: a.angle + turn * t }
}
