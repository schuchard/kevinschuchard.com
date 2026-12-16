// The ground for Snow Line, the game hidden in the rule above the home page
// Timeline. It starts on that rule (y = 0) and trends downhill, in runs of a
// few kinds: rolling hills (the core rhythm), bumpy descents, long descents,
// broad bowls, and jumps. World units are CSS pixels at a zoom of 1, and y points up.
// Pure and seeded, so a test can pin a course.
//
// Between two key points (a peak and a valley) the ground is half a cosine
// wave. So the slope is 0 at every key point, and the slope and the bend are
// known exactly everywhere: the physics needs both.

export type HillPoint = { x: number; y: number }

/** The kinds of run the course is made of. */
export type RunKind = 'rolling' | 'bumps' | 'descent' | 'jump' | 'glide' | 'flight'

/** Where a run starts, its kind, and the course's overall height there. */
export type Run = { x: number; kind: RunKind; base: number }

export type Terrain = {
  readonly points: readonly HillPoint[]
  heightAt(x: number): number
  /** dy/dx. */
  slopeAt(x: number): number
  /** d²y/dx². Below 0 the ground bends away (a crest), above 0 it bends up (a valley). */
  bendAt(x: number): number
  /** The index of the segment that holds x. Generates more course when x is near the end. */
  indexAt(x: number): number
  /** How far down a downhill x is: 0 at the crest, 1 at the valley. Null on an uphill or the flat. */
  downhillAt(x: number): number | null
  /**
   * The course's overall height at x, smooth across whole runs (not each
   * hill): the camera follows it as the course trends downhill.
   */
  baseAt(x: number): number
  /** The runs so far, in order. Empty for a fixed course. */
  readonly runs: readonly Run[]
}

export const UNITS_PER_METRE = 10
/** A flat run-up before the first hill, so a ride starts on the plain rule. */
export const START_FLAT = 300
/** The steepest slope (dy/dx) the generator makes. */
export const MAX_SLOPE = 1.2
/**
 * Hill size. A half wave (crest to valley) is `length` units long, plus
 * `grow` further out. Long enough that a rider coming off a crest at a normal
 * speed can come down on the back of the same hill.
 */
export const HILLS = {
  length: [285, 510],
  grow: 135,
  /** Valley depth and peak height, before growth. Growth adds up to `deepen` and `raise`. */
  valley: [50, 100],
  deepen: 70,
  peak: [20, 70],
  raise: 60,
  /** All heights times this. */
  height: 1.7,
  /** The first valley: a deep drop from the start, so the first press builds real speed. */
  firstValley: 90,
}
/**
 * Raise this when the way the game plays changes (hills, physics, grading, or
 * clock), so old ghosts and links are dropped. version.test.ts checks it.
 */
export const COURSE_VERSION = 11
/** Hills grow from small to full size over this distance after the run-up. */
const RAMP_UP = 40_000
// Farther than the longest run, so baseAt always has the next anchor.
const LOOKAHEAD = 7_000

/** A small seeded random source (mulberry32). Returns numbers in [0, 1). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function build(points: HillPoint[], extend?: (x: number) => void, runs: Run[] = []): Terrain {
  function indexAt(x: number): number {
    extend?.(x + LOOKAHEAD)
    if (x < points[0].x) return 0
    let lo = 0
    let hi = points.length - 1
    // The largest i with points[i].x <= x.
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (points[mid].x <= x) lo = mid
      else hi = mid - 1
    }
    return Math.min(lo, Math.max(0, points.length - 2))
  }

  /** The segment at x, or null outside the points (where the ground is flat). */
  function wave(x: number) {
    const i = indexAt(x)
    const a = points[i]
    const b = points[i + 1]
    if (!b || x < a.x || x > b.x) return null
    const len = b.x - a.x
    const rise = b.y - a.y
    return { a, len, rise, phase: (Math.PI * (x - a.x)) / len }
  }

  return {
    points,
    runs,
    indexAt,
    baseAt(x) {
      indexAt(x)
      if (!runs.length || x <= runs[0].x) return runs[0]?.base ?? 0
      // Straight lines between run starts: smooth enough for a camera.
      for (let i = 1; i < runs.length; i++) {
        const b = runs[i]
        if (x <= b.x) {
          const a = runs[i - 1]
          return a.base + ((b.base - a.base) * (x - a.x)) / (b.x - a.x)
        }
      }
      return runs[runs.length - 1].base
    },
    downhillAt(x) {
      const i = indexAt(x)
      const a = points[i]
      const b = points[i + 1]
      if (!b || b.y >= a.y || x < a.x || x > b.x) return null
      return (x - a.x) / (b.x - a.x)
    },
    heightAt(x) {
      const w = wave(x)
      if (!w) return x < points[0].x ? points[0].y : points[points.length - 1].y
      return w.a.y + (w.rise * (1 - Math.cos(w.phase))) / 2
    },
    slopeAt(x) {
      const w = wave(x)
      return w ? ((w.rise * Math.PI) / (2 * w.len)) * Math.sin(w.phase) : 0
    },
    bendAt(x) {
      const w = wave(x)
      return w ? ((w.rise * Math.PI * Math.PI) / (2 * w.len * w.len)) * Math.cos(w.phase) : 0
    },
  }
}

/** A fixed course, for tests. The ground stays flat outside the points. */
export function terrainFromPoints(points: HillPoint[]): Terrain {
  return build(points.map((p) => ({ ...p })))
}

/**
 * An endless course: a flat run-up, a deep first drop, then runs one after
 * another. Rolling hills are the most common, so the core rhythm stays; bumpy
 * descents, long descents, and big jumps break it up, and big jumps come more
 * often further out. The course trends downhill. No slope is steeper than
 * MAX_SLOPE, and every key point is flat (the ground is smooth everywhere).
 */
export function createTerrain(seed: number): Terrain {
  const rand = seededRandom(seed)
  const points: HillPoint[] = [
    { x: -1_000_000, y: 0 },
    { x: START_FLAT, y: 0 },
  ]
  const runs: Run[] = [{ x: START_FLAT, kind: 'rolling', base: 0 }]
  const between = (lo: number, hi: number) => lo + rand() * (hi - lo)
  const H = HILLS.height
  const last = () => points[points.length - 1]
  /** Adds a key point `dy` above or below the last, at least `len` on, never too steep. */
  const to = (len: number, y: number) => {
    const rise = Math.abs(y - last().y)
    points.push({ x: last().x + Math.max(len, (Math.PI * rise) / (2 * MAX_SLOPE)), y })
  }
  /** The course's overall height, which runs move down. */
  let base = 0
  let previous: RunKind = 'rolling'
  let first = true
  // Start with the familiar rhythm, then a pair of long, open turns. Space
  // the large drops apart and give each one a gentle approach.
  let untilFlight = 2 + Math.floor(rand() * 2)

  const kinds: Record<RunKind, { weight: (k: number) => number; add: (k: number) => void }> = {
    rolling: {
      // Two to four hills around the base: valleys below, peaks above.
      weight: () => 4,
      add: (k) => {
        const hills = 2 + Math.floor(rand() * 3)
        for (let i = 0; i < hills; i++) {
          const len = () => between(HILLS.length[0], HILLS.length[1]) + k * HILLS.grow
          const deep = first
            ? HILLS.firstValley
            : between(HILLS.valley[0], HILLS.valley[1]) + k * HILLS.deepen
          first = false
          to(len(), base - H * deep)
          to(len(), base + H * (between(HILLS.peak[0], HILLS.peak[1]) + k * HILLS.raise))
          base -= H * between(0, 25)
        }
      },
    },
    bumps: {
      // A bumpy run down a slope: small bumps, each a little lower, for a
      // quick tap-and-hop rhythm. Too small to grade a release.
      weight: () => 0.8,
      add: (k) => {
        const bumps = 5 + Math.floor(rand() * 4)
        let y = last().y
        for (let i = 0; i < bumps; i++) {
          y -= H * between(30, 50)
          to(between(85, 130) + k * 30, y)
          y += H * between(12, 22)
          to(between(80, 120) + k * 30, y)
        }
        base = y - H * 20
      },
    },
    descent: {
      // A long, smooth way down to build speed, sometimes with a gentle roller.
      weight: () => 1.2,
      add: (k) => {
        const drop = H * (between(160, 240) + k * 60)
        to(between(900, 1300), last().y - drop)
        if (rand() < 0.5) {
          to(between(300, 400), last().y + H * between(25, 45))
          to(between(600, 900), last().y - H * between(120, 180))
        }
        base = last().y + H * 40
      },
    },
    glide: {
      // Two wide bowls. The second echoes the first with a longer hold.
      weight: () => 1.25,
      add: () => {
        const length = between(830, 1080)
        const drop = between(240, 320)
        for (const stretch of [1, 1.28]) {
          to(length * stretch, last().y - drop * stretch)
          to(length * 0.72, last().y + drop * 0.59)
        }
        base = last().y - 85
      },
    },
    flight: {
      // A fast approach, a short lip and a long, receding landing. The
      // player chooses how long to float before pressing into the slope.
      weight: () => 0,
      add: () => {
        to(between(1210, 1490), last().y - between(410, 500))
        to(340, last().y + between(250, 305))
        to(between(1850, 2230), last().y - between(640, 775))
        to(between(590, 800), last().y + between(105, 145))
        base = last().y - 95
      },
    },
    jump: {
      // A long run-in, a steep kicker, and a long landing slope: big air.
      weight: (k) => 0.55 + 0.65 * k,
      add: (k) => {
        to(between(800, 1100), last().y - H * (between(170, 230) + k * 40))
        to(between(200, 260), last().y + H * (between(70, 105) + k * 20))
        to(between(900, 1300), last().y - H * (between(230, 320) + k * 60))
        to(between(280, 360), last().y + H * between(20, 40))
        base = last().y
      },
    },
  }

  function addRun() {
    const k = Math.min(1, Math.max(0, (last().x - START_FLAT) / RAMP_UP))
    const choose = (): RunKind => {
      if (first) return 'rolling'
      if (untilFlight === 0) return 'flight'
      if (untilFlight === 1) return 'glide'
      const choices = (Object.keys(kinds) as RunKind[]).filter(
        (kind) =>
          kind === 'rolling' ||
          (kind !== previous &&
            !(untilFlight === 2 && kind === 'glide') &&
            !(previous === 'flight' && kind === 'jump'))
      )
      let pick = rand() * choices.reduce((sum, kind) => sum + kinds[kind].weight(k), 0)
      return choices.find((kind) => (pick -= kinds[kind].weight(k)) < 0) ?? 'rolling'
    }
    const kind = choose()
    untilFlight = kind === 'flight' ? 5 + Math.floor(rand() * 4) : untilFlight - 1
    // Each run records the course's height where it starts; the camera
    // blends from one run start to the next.
    if (!first) runs.push({ x: last().x, kind, base })
    kinds[kind].add(k)
    previous = kind
  }

  return build(
    points,
    (x) => {
      while (last().x < x) addRun()
    },
    runs
  )
}
