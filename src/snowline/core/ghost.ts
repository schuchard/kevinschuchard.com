// The ghost in Snow Line: your farthest ride on a course, played back as a
// faint skier in later rides. A ghost keeps only the presses: the physics
// runs on a fixed clock (see sim.ts), so the same presses on the same course
// replay the same ride, step for step. A ghost only makes sense on the course
// it was recorded on, so it keeps its seed. Pure, so tests can drive it.
import { STEP } from './sim'
import { createRide, stepRide, type Ride } from './ride'
import type { Terrain } from './terrain'

export type Ghost = {
  seed: number
  /** How far the ride went, in metres. */
  distance: number
  /**
   * The steps where the button changed, counted from the first step of the
   * ride. The first is 0, the press that started it; then up, down, up...
   */
  presses: number[]
  /** How many steps the ride lasted. */
  steps: number
}

export type GhostPose = { x: number; y: number; angle: number; done: boolean }

/**
 * The course seed for a day: the same course from midnight to midnight, local
 * time. `version` changes the seed when the course generator changes, so a
 * ghost recorded on old hills does not play on new ones.
 */
export function courseSeed(date: Date, version = 0): number {
  const day = `${version}:${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
  // FNV-1a.
  let h = 0x811c9dc5
  for (let i = 0; i < day.length; i++) {
    h ^= day.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

export type Recorder = { seed: number; presses: number[]; steps: number; held: boolean }

export function startRecording(seed: number): Recorder {
  return { seed, presses: [], steps: 0, held: false }
}

/** Notes a step of the ride: call after every step. Steps before the ride starts are not kept. */
export function record(rec: Recorder, ride: Ride): void {
  if (ride.status !== 'riding') return
  if (ride.held !== rec.held || rec.steps === 0) {
    rec.presses.push(rec.steps)
    rec.held = ride.held
  }
  rec.steps++
}

/** The recording, ready to keep, with the distance the ride reached. */
export function finishRecording(rec: Recorder, ride: Ride): Ghost {
  return {
    seed: rec.seed,
    distance: ride.distance,
    presses: [...rec.presses],
    steps: rec.steps,
  }
}

/** A ghost playing: its own ride, stepped forward as time goes on. */
export type GhostRun = {
  ghost: Ghost
  terrain: Terrain
  ride: Ride
  /** Steps run, and the next press to apply. */
  steps: number
  next: number
  held: boolean
  /** The rider before the last step, to draw between steps. */
  before: { x: number; y: number; angle: number }
}

export function playGhost(ghost: Ghost, terrain: Terrain): GhostRun {
  const ride = createRide(terrain)
  const r = ride.rider
  return {
    ghost,
    terrain,
    ride,
    steps: 0,
    next: 0,
    held: false,
    before: { x: r.x, y: r.y, angle: r.angle },
  }
}

function stepGhost(run: GhostRun) {
  const { presses } = run.ghost
  while (run.next < presses.length && presses[run.next] <= run.steps) {
    run.held = run.next % 2 === 0
    run.next++
  }
  const r = run.ride.rider
  run.before = { x: r.x, y: r.y, angle: r.angle }
  stepRide(run.ride, { hold: run.held }, STEP)
  run.steps++
}

/**
 * Where the ghost is `time` seconds into its ride, between steps. After its
 * ride ended, it stays at the end. Going back in time (a new ride) starts it over.
 */
export function ghostAt(run: GhostRun, time: number): GhostPose | null {
  const { ghost } = run
  if (ghost.steps === 0) return null
  // Ride time is added up step by step in floats: snap a time within a hair
  // of a whole step onto that step.
  let at = Math.max(0, time) / STEP
  if (Math.abs(at - Math.round(at)) < 1e-6) at = Math.round(at)
  const done = at >= ghost.steps
  if (done) at = ghost.steps
  // Between step n and step n + 1: run n + 1 steps, and draw part-way back.
  const target = Math.min(Math.floor(at) + 1, ghost.steps)
  if (target < run.steps) Object.assign(run, playGhost(ghost, run.terrain))
  while (run.steps < target) stepGhost(run)
  const a = run.before
  const b = run.ride.rider
  const t = done ? 1 : at - (run.steps - 1)
  let turn = b.angle - a.angle
  turn -= Math.PI * 2 * Math.round(turn / (Math.PI * 2))
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle: a.angle + turn * t, done }
}

/**
 * Checks a ghost read back from storage. Anything malformed is no ghost, and
 * so is the old format, which kept positions instead of presses.
 */
export function parseGhost(value: unknown): Ghost | null {
  if (!value || typeof value !== 'object') return null
  const g = value as Record<string, unknown>
  if (typeof g.seed !== 'number' || typeof g.distance !== 'number') return null
  if (typeof g.steps !== 'number' || !Number.isInteger(g.steps) || g.steps < 0) return null
  const steps = g.steps
  const presses = g.presses
  if (!Array.isArray(presses)) return null
  const inOrder = presses.every(
    (p, i) =>
      Number.isInteger(p) && p >= 0 && p <= steps && (i === 0 || p > (presses[i - 1] as number))
  )
  if (!inOrder) return null
  return { seed: g.seed, distance: g.distance, presses: presses as number[], steps }
}

/** How many courses keep a ghost: today's, and a few shared ones. */
export const GHOSTS_KEPT = 7

/**
 * The ghosts read back from storage, newest first. Accepts the older format
 * too: one ghost on its own.
 */
export function parseGhosts(value: unknown): Ghost[] {
  const list = Array.isArray(value) ? value : [value]
  return list.map(parseGhost).filter((g): g is Ghost => g !== null)
}

/** The list with `ghost` first, in place of any older ghost on its course, and the oldest dropped. */
export function keepGhost(ghosts: Ghost[], ghost: Ghost): Ghost[] {
  return [ghost, ...ghosts.filter((g) => g.seed !== ghost.seed)].slice(0, GHOSTS_KEPT)
}
