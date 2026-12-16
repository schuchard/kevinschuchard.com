// Drawing for Snow Line, in the page colours. The ground is a hairline. The
// rider is a line-drawn skier with blue skis and a small blue square for a
// helmet, a nod to the mark in the site header. Flow, the reward state, gets
// the colour: a slow ripple, drifting snow, and a blue trail.
import type { GhostPose } from '../core/ghost'
import { RELEASE, RIDER_SIZE, releaseValley, type Ride } from '../core/ride'
import type { RiderPose } from '../core/sim'
import type { Terrain } from '../core/terrain'
import {
  SKIER_SCALE,
  drawSkier,
  riderCentre,
  silhouette,
  skierPixels,
  skierRotation,
  type Ink,
  type SkierColors,
} from './skier'

export type Palette = { fg: string; muted: string; accent: string; bg: string }

/**
 * World to screen. The world point (ax, 0) draws at screen (sx, sy). Heights
 * are scaled by rise: at 0 every hill lies flat on the baseline, which is how
 * the course grows out of the page rule and sinks back into it.
 */
export type View = {
  ax: number
  /** The world height drawn at sy: the course's overall height, as it trends downhill. */
  ay: number
  sx: number
  sy: number
  scale: number
  rise: number
  clipL: number
  clipR: number
  lineWidth: number
  riderAlpha: number
}

export const screenX = (v: View, x: number) => v.sx + (x - v.ax) * v.scale
export const screenY = (v: View, y: number) => v.sy - (y - v.ay) * v.rise * v.scale
const worldX = (v: View, px: number) => v.ax + (px - v.sx) / v.scale
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

const FONT = '500 12px "Mona Sans Variable", "Helvetica Neue", Helvetica, Arial, sans-serif'
const BIG_FONT = '700 20px "Mona Sans Variable", "Helvetica Neue", Helvetica, Arial, sans-serif'

// ---------- Particles: Flow sparks and snow ----------

/** A small square thrown off the skier: blue sparks in Flow, grey snow on the ground. */
export type Spark = {
  x: number
  y: number
  vx: number
  vy: number
  age: number
  life: number
  snow?: boolean
  /** A soft puff of powder: a growing, fading round cloud. */
  puff?: boolean
}

export function stepSparks(sparks: Spark[], dt: number): Spark[] {
  for (const p of sparks) {
    p.age += dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    // Snow grains fall back down; powder puffs hang and slow; sparks drift.
    if (p.puff) {
      p.vx *= 1 - 2.5 * dt
      p.vy *= 1 - 2 * dt
    } else if (p.snow) p.vy -= 600 * dt
  }
  return sparks.filter((p) => p.age < p.life)
}

function drawSparks(ctx: CanvasRenderingContext2D, v: View, sparks: Spark[], palette: Palette) {
  if (v.riderAlpha <= 0.01) return
  ctx.save()
  for (const p of sparks) {
    const t = p.age / p.life
    if (p.puff) {
      // A soft cloud that grows and thins: no hard edge, so puffs that
      // overlap blend into one plume instead of a stack of discs.
      const r = lerp(6, 28, 1 - (1 - t) ** 2) * Math.max(0.6, v.scale)
      ctx.globalAlpha = v.riderAlpha * 0.75 * (1 - t) * Math.min(1, t * 6)
      ctx.drawImage(
        glowImage(palette.muted),
        screenX(v, p.x) - r,
        screenY(v, p.y) - r,
        r * 2,
        r * 2
      )
      continue
    }
    const size = p.snow ? Math.max(1.5, 3.5 * (1 - t)) : Math.max(1.3, 4 * v.scale * (1 - t))
    ctx.fillStyle = p.snow ? palette.muted : palette.accent
    ctx.globalAlpha = v.riderAlpha * (1 - t) * (p.snow ? 0.7 : 0.9)
    ctx.fillRect(screenX(v, p.x) - size / 2, screenY(v, p.y) - size / 2, size, size)
  }
  ctx.restore()
}

// ---------- Rings ----------

/**
 * A ring that bursts out from the skier. It moves with the skier: a ring left
 * where it started stays behind on the ground as the camera follows the ride.
 */
export type Ring = {
  age: number
  life: number
  delay: number
  /** How far it spreads, in pixels. */
  reach?: number
}

export function stepRings(rings: Ring[], dt: number): Ring[] {
  for (const r of rings) r.age += dt
  return rings.filter((r) => r.age < r.delay + r.life)
}

function drawRings(
  ctx: CanvasRenderingContext2D,
  v: View,
  rings: Ring[],
  at: RiderPose,
  palette: Palette
) {
  if (!rings.length) return
  const c = riderCentre(at)
  const x = screenX(v, c.x)
  const y = screenY(v, c.y)
  ctx.save()
  ctx.strokeStyle = palette.accent
  for (const r of rings) {
    const t = (r.age - r.delay) / r.life
    if (t <= 0) continue
    const eased = 1 - (1 - t) ** 3
    ctx.globalAlpha = v.riderAlpha * (1 - t)
    ctx.lineWidth = lerp(3, 0.5, t)
    ctx.beginPath()
    ctx.arc(x, y, 12 + eased * (r.reach ?? 150), 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

// ---------- Snow in Flow ----------

/** A snowflake drifting past in Flow, in screen pixels. `z` is depth: over 1 is in front of the skier. */
export type Flake = { x: number; y: number; z: number }

/** Small grains, slightly elongated in the direction they drift. */
function drawFlakes(
  ctx: CanvasRenderingContext2D,
  flakes: Flake[],
  palette: Palette,
  alpha: number,
  front: boolean
) {
  if (alpha <= 0.01 || !flakes.length) return
  ctx.save()
  ctx.strokeStyle = palette.muted
  ctx.lineCap = 'round'
  for (const f of flakes) {
    if (f.z > 1 !== front) continue
    const len = 0.4 + 1.25 * f.z
    ctx.globalAlpha = alpha * (0.13 + 0.21 * f.z)
    ctx.lineWidth = 1 + 1.2 * f.z
    ctx.beginPath()
    ctx.moveTo(f.x, f.y)
    ctx.lineTo(f.x + len, f.y - len * 0.18)
    ctx.stroke()
  }
  ctx.restore()
}

// ---------- Ground ----------

/**
 * A shadow on the ground under the skier in the air, smaller and fainter the
 * higher it flies: it shows how high a jump is, and where it comes down.
 */
function drawAirShadow(
  ctx: CanvasRenderingContext2D,
  v: View,
  ride: Ride,
  at: RiderPose,
  palette: Palette
) {
  if (ride.status !== 'riding' || ride.rider.grounded || v.riderAlpha <= 0.01) return
  const ground = ride.terrain.heightAt(at.x)
  const height = at.y - ground
  if (height <= 4) return
  const k = Math.min(1, Math.max(0, 1 - height / 700))
  const S = RIDER_SIZE * SKIER_SCALE * v.scale
  // Along the slope under the skier, as it is drawn on screen.
  const t = ride.terrain
  const slope = Math.atan2(
    screenY(v, t.heightAt(at.x + 5)) - screenY(v, t.heightAt(at.x - 5)),
    screenX(v, at.x + 5) - screenX(v, at.x - 5)
  )
  // A soft light in the ink colour, squashed flat: it fades at every edge,
  // so it reads as a shadow, not a bar.
  const rx = S * (0.5 + 0.3 * k)
  const ry = 3 + 4 * k
  ctx.save()
  ctx.translate(screenX(v, at.x), screenY(v, ground))
  ctx.rotate(slope)
  ctx.globalAlpha = v.riderAlpha * (0.45 + 0.55 * k) * Math.min(1, (height - 4) / 20)
  ctx.drawImage(glowImage(palette.fg), -rx, -ry, rx * 2, ry * 2)
  ctx.restore()
}

function drawTerrain(ctx: CanvasRenderingContext2D, v: View, terrain: Terrain, palette: Palette) {
  ctx.strokeStyle = palette.fg
  ctx.lineWidth = v.lineWidth
  ctx.lineJoin = 'round'
  ctx.beginPath()
  // Sample the curve every few screen pixels.
  for (let px = v.clipL; ; px += 3) {
    const x = Math.min(px, v.clipR)
    const y = screenY(v, terrain.heightAt(worldX(v, x)))
    if (x === v.clipL) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
    if (x >= v.clipR) break
  }
  ctx.stroke()
}

// ---------- The skier ----------

export { riderCentre }

/** Live look settings, so the dev tuning panel can switch them mid-ride. */
export const LOOK = {
  /** The boost effect (a good release or a clean landing): 0 the blue trail only, 1 a glow pulse. */
  boost: 1,
}

/** The skier figure (skier.ts) drawn with Canvas 2D. */
function canvasInk(ctx: CanvasRenderingContext2D): Ink {
  return {
    line(pts, width, color, alpha) {
      ctx.globalAlpha = alpha
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.beginPath()
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.stroke()
    },
    dot([x, y], r, color, alpha) {
      ctx.globalAlpha = alpha
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2)
      ctx.fill()
    },
    oval([x, y], rx, ry, color, alpha) {
      ctx.globalAlpha = alpha
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
      ctx.fill()
    },
    shape(pts, color, alpha) {
      ctx.globalAlpha = alpha
      ctx.fillStyle = color
      ctx.beginPath()
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.closePath()
      ctx.fill()
    },
  }
}

/**
 * Draws the skier standing on world point (x, y) at `angle`. `wind` (0 to 1)
 * sets how far the scarf streams; `time` makes it wave. `fly` (0 to 1) is how
 * far into the flying pose a jump has gone.
 */
function drawSkierAt(
  ctx: CanvasRenderingContext2D,
  v: View,
  x: number,
  y: number,
  angle: number,
  tuck: number,
  colors: SkierColors,
  alpha: number,
  wind = 0,
  time = 0,
  fly = 0
) {
  if (alpha <= 0.01) return
  ctx.save()
  ctx.translate(screenX(v, x), screenY(v, y))
  ctx.rotate(skierRotation(angle, tuck, fly))
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  try {
    drawSkier(canvasInk(ctx), skierPixels(v.scale), colors, { tuck, fly, wind, time, alpha })
  } finally {
    // A throw must not leave the saved state on the stack: it grows every frame.
    ctx.restore()
  }
}

/** The skier in the page's colours. */
export const skierColors = (palette: Palette): SkierColors => ({
  ink: palette.fg,
  jacket: palette.accent,
  helmet: palette.accent,
  lens: palette.bg,
  // Ink, not blue: a blue scarf vanished against the blue jacket.
  scarf: palette.fg,
})

/**
 * The skier on its own, standing on the bottom edge of a small canvas, for
 * the hint on the page. `width` and `height` are in CSS pixels.
 */
export function drawSkierPreview(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: Palette
) {
  // The figure, helmet to skis, is about 1.35 skier units tall.
  const scale = height / (RIDER_SIZE * SKIER_SCALE * 1.35)
  const v: View = {
    ax: 0,
    ay: 0,
    sx: width / 2,
    sy: height - 1,
    scale,
    rise: 1,
    clipL: 0,
    clipR: width,
    lineWidth: 1,
    riderAlpha: 1,
  }
  drawSkierAt(ctx, v, 0, 0, 0, 0.25, skierColors(palette), 1)
}

function drawRider(
  ctx: CanvasRenderingContext2D,
  v: View,
  ride: Ride,
  at: RiderPose,
  tuck: number,
  fly: number,
  palette: Palette
) {
  const r = ride.rider
  const speed = r.grounded ? r.speed : Math.hypot(r.vx, r.vy)
  drawSkierAt(
    ctx,
    v,
    at.x,
    at.y,
    at.angle,
    tuck,
    skierColors(palette),
    v.riderAlpha,
    ride.status === 'riding' ? Math.min(1, speed / 1100) : 0,
    ride.time,
    fly
  )
}

/**
 * The ghost of your best ride on this course: a faint grey skier, labelled.
 * After its ride ended, it waits fainter where that ride stopped.
 */
function drawGhost(
  ctx: CanvasRenderingContext2D,
  v: View,
  pose: GhostPose,
  palette: Palette,
  flow: number
) {
  const opacity = v.riderAlpha * (1 - flow)
  if (opacity <= 0.01) return
  const S = RIDER_SIZE * v.scale
  const px = screenX(v, pose.x)
  if (px < v.clipL - S * 2 || px > v.clipR + S * 2) return
  const alpha = opacity * (pose.done ? 0.2 : 0.35)
  drawSkierAt(ctx, v, pose.x, pose.y, pose.angle, 0.3, silhouette(palette.muted), alpha)
  ctx.save()
  ctx.globalAlpha = opacity * (pose.done ? 0.3 : 0.6)
  ctx.fillStyle = palette.muted
  ctx.font = FONT
  ctx.textAlign = 'center'
  ctx.textBaseline = 'bottom'
  ctx.fillText('Best', px, screenY(v, pose.y) - S * SKIER_SCALE * 1.45)
  ctx.restore()
}

// ---------- Trail and afterimages ----------

/**
 * A point of the trail: where the skis meet the ground (or fly), whether it
 * was in the air, whether a boost was on, and whether the button was held.
 */
export type TrailPoint = { x: number; y: number; air: boolean; boost: boolean; held: boolean }

/**
 * A ribbon along one run of trail points, from a fine tail to `width` at the
 * skier, fading in from the tail.
 */
function drawRibbon(
  ctx: CanvasRenderingContext2D,
  v: View,
  run: TrailPoint[],
  from: number,
  total: number,
  width: number,
  color: string,
  alpha: number
) {
  if (run.length < 2) return
  const pts = run.map((p) => [screenX(v, p.x), screenY(v, p.y)] as const)
  // Distance along the run on screen, to taper both ends to a point: a ribbon
  // cut square at the skier's boots looked like a hard edge behind it.
  const along = [0]
  for (let i = 1; i < pts.length; i++) {
    along.push(along[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  }
  const length = along[along.length - 1]
  const ease = (x: number) => {
    const t = Math.min(1, Math.max(0, x))
    return t * t * (3 - 2 * t)
  }
  const left: [number, number][] = []
  const right: [number, number][] = []
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(pts.length - 1, i + 1)]
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const len = Math.hypot(dx, dy) || 1
    // Wider toward the skier, and pointed at both ends of the run.
    const ends = ease(along[i] / 24) * ease((length - along[i]) / 40)
    const w = ((width * (from + i + 1)) / total / 2) * ends
    left.push([pts[i][0] - (dy / len) * w, pts[i][1] + (dx / len) * w])
    right.push([pts[i][0] + (dy / len) * w, pts[i][1] - (dx / len) * w])
  }
  const tail = pts[0]
  const head = pts[pts.length - 1]
  const g = ctx.createLinearGradient(tail[0], tail[1], head[0], head[1])
  g.addColorStop(0, 'transparent')
  g.addColorStop(1, color)
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.fillStyle = g
  ctx.beginPath()
  left.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1])
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

/**
 * The trail shows the button. Held, the skier leaves a dark ribbon, on the
 * ground and in the air. Let go, a flight leaves a soft grey ribbon, and the
 * ground has no trail: the ground line is the trail. A boost leaves a wider
 * blue ribbon over both.
 */
function drawTrail(
  ctx: CanvasRenderingContext2D,
  v: View,
  trail: TrailPoint[],
  palette: Palette,
  flow: number
) {
  if (trail.length < 2 || v.riderAlpha <= 0.01) return
  const runs = (keep: (p: TrailPoint) => boolean) => {
    const out: { from: number; points: TrailPoint[] }[] = []
    let current: TrailPoint[] = []
    let start = 0
    trail.forEach((p, i) => {
      if (keep(p)) {
        if (!current.length) start = i
        current.push(p)
      } else if (current.length) {
        out.push({ from: start, points: current })
        current = []
      }
    })
    if (current.length) out.push({ from: start, points: current })
    return out
  }
  const n = trail.length
  for (const r of runs((p) => p.air && !p.held && !p.boost)) {
    drawRibbon(ctx, v, r.points, r.from, n, 4, palette.muted, v.riderAlpha * 0.55)
  }
  for (const r of runs((p) => p.held && !p.boost)) {
    drawRibbon(ctx, v, r.points, r.from, n, 6, palette.fg, v.riderAlpha * 0.75)
  }
  const boostWidth = lerp(7, 4, flow)
  for (const r of runs((p) => p.boost)) {
    drawRibbon(ctx, v, r.points, r.from, n, boostWidth, palette.accent, v.riderAlpha * 0.8)
  }
}

/**
 * The boost effect drawn on the rider (a good release or a clean landing):
 * with LOOK.boost 1, a soft round glow; the pulse ring is a Ring the engine
 * adds at the moment of the boost.
 */
/** A CSS colour as [r, g, b]. The page tokens are oklch(): the browser paints one pixel, and we read it. */
function rgbOf(css: string): [number, number, number] {
  const c = document.createElement('canvas')
  c.width = 1
  c.height = 1
  const ctx = c.getContext('2d', { willReadFrequently: true })
  if (!ctx) return [94, 129, 172]
  ctx.fillStyle = css
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return [r, g, b]
}

/**
 * A soft round light in `css`, drawn once for each colour. The gradient
 * fades to the same colour at no opacity: a fade to "transparent" passes
 * through grey on the way.
 */
const glows = new Map<string, HTMLCanvasElement>()
function glowImage(css: string): HTMLCanvasElement {
  const known = glows.get(css)
  if (known) return known
  const size = 128
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')
  if (ctx) {
    const [r, g, b] = rgbOf(css)
    const half = size / 2
    const gradient = ctx.createRadialGradient(half, half, 0, half, half, half)
    // Eased, so the light has no visible edge.
    for (let i = 0; i <= 8; i++) {
      const t = i / 8
      gradient.addColorStop(t, `rgba(${r},${g},${b},${(0.42 * (1 - t) ** 2).toFixed(3)})`)
    }
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, size, size)
  }
  glows.set(css, c)
  return c
}

function drawBoost(
  ctx: CanvasRenderingContext2D,
  v: View,
  ride: Ride,
  at: RiderPose,
  palette: Palette
) {
  if (ride.boost <= 0 || ride.status !== 'riding' || v.riderAlpha <= 0.01) return
  const fade = Math.min(1, ride.boost / 0.4)
  if (Math.round(LOOK.boost) === 1) {
    // A glow: a soft round blue light behind the body, fading at the edge.
    const c = riderCentre(at)
    const S = RIDER_SIZE * SKIER_SCALE * v.scale
    const x = screenX(v, c.x)
    const y = screenY(v, c.y) - S * 0.15
    const r = S * 1.1
    ctx.save()
    ctx.globalAlpha = v.riderAlpha * fade
    ctx.drawImage(glowImage(palette.accent), x - r, y - r, r * 2, r * 2)
    ctx.restore()
  }
}

// ---------- Words ----------

/** A word that floats up over the rider and fades. `big` is for Flow. */
export type Pop = { text: string; age: number; big?: boolean }

const POP_LIFE = 1.6
const BIG_POP_LIFE = 2.2

export function stepPops(pops: Pop[], dt: number): Pop[] {
  for (const p of pops) p.age += dt
  return pops.filter((p) => p.age < (p.big ? BIG_POP_LIFE : POP_LIFE))
}

/** Pinned to the rider, not to the ground: the camera moves with the rider, so it stays in view. */
function drawPops(
  ctx: CanvasRenderingContext2D,
  v: View,
  at: RiderPose,
  pops: Pop[],
  palette: Palette
) {
  const x = screenX(v, at.x)
  const y = screenY(v, at.y) - RIDER_SIZE * SKIER_SCALE * v.scale * 1.4 - 10
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'bottom'
  for (const p of pops) {
    const t = p.age / (p.big ? BIG_POP_LIFE : POP_LIFE)
    ctx.font = p.big ? BIG_FONT : FONT
    ctx.fillStyle = p.big ? palette.accent : palette.fg
    // Hold, then fade in the last third. A big word grows in a little first.
    ctx.globalAlpha = v.riderAlpha * Math.min(1, 3 * (1 - t))
    const grow = p.big ? 0.8 + 0.2 * Math.min(1, t * 6) : 1
    ctx.save()
    ctx.translate(x, y - t * (p.big ? 22 : 14))
    ctx.scale(grow, grow)
    ctx.fillText(p.text, 0, 0)
    ctx.restore()
  }
  ctx.restore()
}

// ---------- The valley cue ----------

/** The mark in the snow, in world units, so it keeps its size next to the skier on any screen. */
const MARK = { up: 9, down: 5, upNow: 16, width: 3 }

/**
 * The valley cue: a short mark across the snow at the bottom of the valley,
 * where to let go. It shows while you hold on the way down, and grows at the
 * moment to let go (the perfect window). Drawn behind the skier.
 */
function drawCue(ctx: CanvasRenderingContext2D, v: View, ride: Ride, palette: Palette) {
  const r = ride.rider
  if (ride.status !== 'riding' || !ride.held || !r.grounded || v.riderAlpha < 0.5) return
  const valley = releaseValley(ride)?.valley
  if (!valley) return
  const now = Math.abs(valley.x - r.x) / Math.max(r.speed, 1) <= RELEASE.perfect
  const k = v.scale
  const x = screenX(v, valley.x)
  const y = screenY(v, valley.y)
  ctx.save()
  ctx.strokeStyle = palette.accent
  ctx.lineCap = 'round'
  ctx.globalAlpha = v.riderAlpha * (now ? 1 : 0.6)
  ctx.lineWidth = Math.max(2, (now ? MARK.width * 1.6 : MARK.width) * k)
  ctx.beginPath()
  ctx.moveTo(x, y + MARK.down * k)
  ctx.lineTo(x, y - (now ? MARK.upNow : MARK.up) * k)
  ctx.stroke()
  ctx.restore()
}

/**
 * Fine strands of colour lift off the skier's actual path. Each starts at
 * the skis and spreads as the trace gets older. Anchor the spacing in world
 * distance so it stays the same on a high refresh rate screen.
 */
function drawWake(ctx: CanvasRenderingContext2D, v: View, scene: Scene) {
  const { trail, flow, palette, rider } = scene
  if (trail.length < 3) return
  const span = Math.max(1, rider.x - trail[0].x)
  const length = Math.min(span, (v.sx + 80) / v.scale)
  const width = Math.min(70, length * v.scale * 0.2)
  const ink = ctx.createLinearGradient(v.sx - length * v.scale, 0, v.sx, 0)
  ink.addColorStop(0, 'transparent')
  ink.addColorStop(0.55, palette.accent)
  ink.addColorStop(1, palette.accent)
  ctx.save()
  ctx.strokeStyle = ink
  ctx.lineJoin = 'round'
  for (let i = 0; i < 7; i++) {
    ctx.beginPath()
    for (const p of trail) {
      const t = (rider.x - p.x) / length
      if (t > 1) continue
      const wave = Math.sin(5 * t + scene.ride.time * 1.4 + i * 0.75)
      const drift = width * t * (0.35 + 0.14 * i + wave * 0.36)
      ctx.lineTo(screenX(v, p.x), screenY(v, p.y) - drift)
    }
    ctx.lineWidth = i === 3 ? 12 : 1.1
    ctx.globalAlpha = flow * v.riderAlpha * (i === 3 ? 0.07 : 0.37)
    ctx.stroke()
  }
  ctx.restore()
}

// ---------- The scene ----------

/** Everything a renderer draws in one frame. */
export type Scene = {
  ride: Ride
  /** Where to draw the rider: part-way between the last two physics steps. */
  rider: RiderPose
  trail: TrailPoint[]
  pops: Pop[]
  sparks: Spark[]
  rings: Ring[]
  reducedMotion: boolean
  /** Snow drifting past in Flow. */
  flakes: Flake[]
  ghost: GhostPose | null
  /** 0 standing, 1 tucked: eased toward the button. */
  tuck: number
  /** 0 on the ground, 1 in full flight: follows the arc of a jump. */
  fly?: number
  /** 0 to 1: how strongly Flow shows (eases in and out). */
  flow: number
  palette: Palette
  /** Show the valley cue: the mark in the snow where to let go. */
  cue?: boolean
}

export function drawScene(ctx: CanvasRenderingContext2D, v: View, scene: Scene) {
  const { ride, palette } = scene

  const snowAlpha = v.riderAlpha * scene.flow
  drawFlakes(ctx, scene.flakes, palette, snowAlpha, false)
  ctx.save()
  ctx.beginPath()
  ctx.rect(v.clipL, 0, v.clipR - v.clipL, ctx.canvas.height)
  ctx.clip()
  drawTerrain(ctx, v, ride.terrain, palette)
  ctx.restore()
  drawAirShadow(ctx, v, ride, scene.rider, palette)
  if (scene.flow > 0.01 && !scene.reducedMotion) drawWake(ctx, v, scene)
  drawTrail(ctx, v, scene.trail, palette, scene.flow)
  if (scene.ghost) drawGhost(ctx, v, scene.ghost, palette, scene.flow)
  drawRings(ctx, v, scene.rings, scene.rider, palette)
  drawSparks(ctx, v, scene.sparks, palette)
  if (scene.cue) drawCue(ctx, v, ride, palette)
  drawBoost(ctx, v, ride, scene.rider, palette)
  drawRider(ctx, v, ride, scene.rider, scene.tuck, scene.fly ?? 0, palette)
  drawFlakes(ctx, scene.flakes, palette, snowAlpha, true)
  drawPops(ctx, v, scene.rider, scene.pops, palette)
}
