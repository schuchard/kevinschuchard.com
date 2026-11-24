// The ghost in Snow Line: a recording of your farthest ride on today's course,
// played back as a faint square in later rides. A ghost only makes sense on
// the course it was recorded on, so the course is the same all day (the seed
// comes from the date) and a ghost keeps its seed. Pure, so tests can drive it.

/** Samples per second. Playback interpolates between them. */
export const GHOST_RATE = 20

export type Ghost = {
  seed: number
  /** How far the ride went, in metres. */
  distance: number
  x: number[]
  y: number[]
  angle: number[]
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

export type Recorder = Ghost

export function startRecording(seed: number): Recorder {
  return { seed, distance: 0, x: [], y: [], angle: [] }
}

/** Adds a sample for every sample time up to `time` (seconds since the ride started). */
export function record(
  rec: Recorder,
  time: number,
  pose: { x: number; y: number; angle: number },
  distance: number
) {
  rec.distance = distance
  // The next sample time comes from the count, so rounding does not add up.
  while (rec.x.length / GHOST_RATE <= time + 1e-9) {
    rec.x.push(Math.round(pose.x * 10) / 10)
    rec.y.push(Math.round(pose.y * 10) / 10)
    rec.angle.push(Math.round(pose.angle * 1000) / 1000)
  }
}

/** The recording, ready to keep. */
export function finishRecording(rec: Recorder): Ghost {
  return { seed: rec.seed, distance: rec.distance, x: rec.x, y: rec.y, angle: rec.angle }
}

/** Where the ghost is `time` seconds into its ride. After its ride ended, it stays at the end. */
export function ghostAt(ghost: Ghost, time: number): GhostPose | null {
  const n = ghost.x.length
  if (n === 0) return null
  const at = Math.max(0, time) * GHOST_RATE
  if (at >= n - 1) {
    return { x: ghost.x[n - 1], y: ghost.y[n - 1], angle: ghost.angle[n - 1], done: true }
  }
  const i = Math.floor(at)
  const t = at - i
  // Turn the short way round between two angles.
  let turn = ghost.angle[i + 1] - ghost.angle[i]
  turn -= Math.PI * 2 * Math.round(turn / (Math.PI * 2))
  return {
    x: ghost.x[i] + (ghost.x[i + 1] - ghost.x[i]) * t,
    y: ghost.y[i] + (ghost.y[i + 1] - ghost.y[i]) * t,
    angle: ghost.angle[i] + turn * t,
    done: false,
  }
}

/** Checks a ghost read back from storage. Anything malformed is no ghost. */
export function parseGhost(value: unknown): Ghost | null {
  if (!value || typeof value !== 'object') return null
  const g = value as Record<string, unknown>
  const numbers = (a: unknown): a is number[] =>
    Array.isArray(a) && a.every((n) => typeof n === 'number' && Number.isFinite(n))
  if (typeof g.seed !== 'number' || typeof g.distance !== 'number') return null
  if (!numbers(g.x) || !numbers(g.y) || !numbers(g.angle)) return null
  if (g.x.length !== g.y.length || g.x.length !== g.angle.length) return null
  return { seed: g.seed, distance: g.distance, x: g.x, y: g.y, angle: g.angle }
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
