// Drawing for Snow Line, in the page colours. The ground is a hairline. The
// rider is a line-drawn skier with blue skis and a small blue square for a
// helmet, a nod to the mark in the site header. Flow, the reward state, gets
// the colour: a ring burst, sparks, speed streaks, and a blue trail.
import type { GhostPose } from '../core/ghost'
import { RELEASE, RIDER_SIZE, releaseValley, type Ride } from '../core/ride'
import type { RiderPose } from '../core/sim'
import type { Terrain } from '../core/terrain'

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
      ctx.fillStyle = palette.muted
      ctx.globalAlpha = v.riderAlpha * 0.22 * (1 - t) * Math.min(1, t * 8)
      ctx.beginPath()
      ctx.arc(
        screenX(v, p.x),
        screenY(v, p.y),
        lerp(3, 16, t) * Math.max(0.6, v.scale),
        0,
        Math.PI * 2
      )
      ctx.fill()
      continue
    }
    const size = p.snow ? Math.max(1.5, 3.5 * (1 - t)) : Math.max(2, 8 * v.scale * (1 - t))
    ctx.fillStyle = p.snow ? palette.muted : palette.accent
    ctx.globalAlpha = v.riderAlpha * (1 - t) * (p.snow ? 0.7 : 0.9)
    ctx.fillRect(screenX(v, p.x) - size / 2, screenY(v, p.y) - size / 2, size, size)
  }
  ctx.restore()
}

// ---------- Flow: ring bursts and speed streaks ----------

/** A ring that bursts out from where Flow began. */
export type Ring = {
  x: number
  y: number
  age: number
  life: number
  delay: number
  /** How far it spreads, in pixels. The Flow burst spreads 150. */
  reach?: number
}

export function stepRings(rings: Ring[], dt: number): Ring[] {
  for (const r of rings) r.age += dt
  return rings.filter((r) => r.age < r.delay + r.life)
}

function drawRings(ctx: CanvasRenderingContext2D, v: View, rings: Ring[], palette: Palette) {
  ctx.save()
  ctx.strokeStyle = palette.accent
  for (const r of rings) {
    const t = (r.age - r.delay) / r.life
    if (t <= 0) continue
    const eased = 1 - (1 - t) ** 3
    ctx.globalAlpha = v.riderAlpha * (1 - t)
    ctx.lineWidth = lerp(3, 0.5, t)
    ctx.beginPath()
    ctx.arc(screenX(v, r.x), screenY(v, r.y), 12 + eased * (r.reach ?? 150), 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

/** A streak across the screen in Flow, in screen pixels: the rush of speed. */
export type Streak = { x: number; y: number; len: number; speed: number }

export function stepStreaks(streaks: Streak[], dt: number): Streak[] {
  for (const s of streaks) s.x -= s.speed * dt
  return streaks.filter((s) => s.x + s.len > 0)
}

function drawStreaks(
  ctx: CanvasRenderingContext2D,
  streaks: Streak[],
  palette: Palette,
  alpha: number
) {
  if (!streaks.length) return
  ctx.save()
  ctx.lineCap = 'round'
  for (const s of streaks) {
    const g = ctx.createLinearGradient(s.x, s.y, s.x + s.len, s.y)
    g.addColorStop(0, palette.accent)
    g.addColorStop(1, 'transparent')
    ctx.strokeStyle = g
    ctx.globalAlpha = alpha * 0.45
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(s.x, s.y)
    ctx.lineTo(s.x + s.len, s.y)
    ctx.stroke()
  }
  ctx.restore()
}

// ---------- Ground ----------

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

/** About the middle of the skier, which stands on the ground (or flies) at the rider's point. */
export function riderCentre(r: RiderPose): { x: number; y: number } {
  const half = RIDER_SIZE / 2
  return { x: r.x - Math.sin(r.angle) * half, y: r.y + Math.cos(r.angle) * half }
}

type Pt = [number, number]

/** The skier is drawn larger than the physics size, so the figure reads clearly. */
const SKIER_SCALE = 1.5

/** Live look settings, so the dev tuning panel can switch them mid-ride. */
export const LOOK = {
  /** The boost effect (a good release or a clean landing): 0 the blue trail only, 1 a glow pulse. */
  boost: 1,
}

/** The skier's colours. One colour for all of them gives a silhouette (the ghost). */
type SkierColors = {
  /** Pants, boots, gloves, skis or board, poles, goggles. */
  ink: string
  /** The jacket or suit, and the helmet or hat. */
  jacket: string
  helmet: string
  /** Glints and the race bib: the page colour. */
  lens: string
  /** The scarf that streams in the wind. */
  scarf: string
}

const silhouette = (c: string): SkierColors => ({
  ink: c,
  jacket: c,
  helmet: c,
  lens: 'transparent',
  scarf: c,
})

/** Drawing tools in the skier's local units: x forward, y up, boots on the ground at 0. */
type Pen = {
  /**
   * A joint between its standing and tucked positions, and then toward its
   * position in flight (when given) as the skier flies.
   */
  at: (stand: Pt, tuck: Pt, fly?: Pt) => Pt
  /** How far into the flying pose, 0 on the ground to 1 high in a jump. */
  flying: number
  line: (pts: Pt[], width: number, color: string, alpha?: number) => void
  dot: (pt: Pt, r: number, color: string) => void
  /** An oval, `rx` along x and `ry` along y. */
  oval: (pt: Pt, rx: number, ry: number, color: string) => void
  /** Goggles across the front of a round (or oval) head, kept inside it. */
  goggles: (head: Pt, r: number, colors: SkierColors, ry?: number) => void
  /** The scarf, streaming back from `neck` with speed. */
  streamer: (neck: Pt, color: string) => void
}

/**
 * The skis: one long line with an upturned tip. In
 * flight they slide forward under the boots, like a ski jumper's, so the
 * tips reach past the head.
 */
function skis(pen: Pen, colors: SkierColors) {
  const ahead = 0.3 * pen.flying
  const pts: Pt[] = [
    [-0.78 + ahead, 0.035],
    [0.7 + ahead, 0.035],
    [0.85 + ahead, 0.14],
  ]
  pen.line(pts, 0.06, colors.ink)
}

/** The pole from the hand to its tip, with a basket near the tip. */
function pole(pen: Pen, hand: Pt, tip: Pt, colors: SkierColors) {
  pen.line([hand, tip], 0.03, colors.ink)
  const dx = hand[0] - tip[0]
  const dy = hand[1] - tip[1]
  const l = Math.hypot(dx, dy) || 1
  const b: Pt = [tip[0] + (dx / l) * 0.08, tip[1] + (dy / l) * 0.08]
  pen.line(
    [
      [b[0] - (dy / l) * 0.05, b[1] + (dx / l) * 0.05],
      [b[0] + (dy / l) * 0.05, b[1] - (dx / l) * 0.05],
    ],
    0.025,
    colors.ink
  )
}

/**
 * The skier, a racer: a sleek blue suit, an oval race helmet with goggles, a scarf,
 * a race bib, and poles tucked back in a deep egg tuck.
 */
function skier(pen: Pen, c: SkierColors) {
  // In flight: legs straight, the body laid forward over the skis, arms back
  // along the sides, poles trailing.
  const knee = pen.at([0.2, 0.42], [0.36, 0.27], [0.29, 0.18])
  const hip = pen.at([-0.03, 0.68], [-0.12, 0.38], [0.55, 0.25])
  const shoulder = pen.at([0.17, 0.98], [0.36, 0.56], [0.88, 0.35])
  const head = pen.at([0.27, 1.17], [0.58, 0.64], [1.06, 0.42])
  const neck = pen.at([0.21, 1.06], [0.47, 0.6], [0.97, 0.38])
  const elbow = pen.at([0.34, 0.78], [0.44, 0.4], [0.64, 0.36])
  const hand = pen.at([0.5, 0.74], [0.62, 0.48], [0.34, 0.33])
  const tip = pen.at([-0.36, 0.04], [-0.62, 0.5], [-0.48, 0.2])
  const ankle: Pt = [0.02, 0.1]
  pen.streamer(neck, c.scarf)
  pole(pen, hand, tip, c)
  pen.line(
    [[ankle[0] - 0.08, ankle[1]], [knee[0] - 0.07, knee[1] + 0.02], hip],
    0.14,
    c.jacket,
    0.7
  )
  skis(pen, c)
  pen.line(
    [
      [ankle[0] - 0.1, 0.09],
      [ankle[0] + 0.12, 0.09],
    ],
    0.11,
    c.ink
  )
  pen.line([ankle, knee, hip], 0.15, c.jacket)
  pen.line([hip, shoulder], 0.27, c.jacket)
  // The race bib: a pale patch on the suit.
  const mid = (t: number): Pt => [
    hip[0] + (shoulder[0] - hip[0]) * t,
    hip[1] + (shoulder[1] - hip[1]) * t,
  ]
  pen.line([mid(0.38), mid(0.66)], 0.13, c.lens)
  pen.line([shoulder, elbow, hand], 0.1, c.jacket)
  pen.dot(hand, 0.055, c.ink)
  // A race helmet, longer than it is tall, over a chin, with goggles.
  pen.dot([head[0] + 0.06, head[1] - 0.09], 0.06, c.jacket)
  pen.oval(head, 0.16, 0.125, c.helmet)
  pen.goggles(head, 0.16, c, 0.125)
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
  const S = RIDER_SIZE * SKIER_SCALE * v.scale
  const p = ([lx, ly]: Pt): [number, number] => [lx * S, -ly * S]
  const pen: Pen = {
    at(a, b, f) {
      const x = lerp(a[0], b[0], tuck)
      const y = lerp(a[1], b[1], tuck)
      return f ? [lerp(x, f[0], fly), lerp(y, f[1], fly)] : [x, y]
    },
    flying: fly,
    line(pts, width, color, a = 1) {
      ctx.globalAlpha = alpha * a
      ctx.strokeStyle = color
      ctx.lineWidth = Math.max(1, width * S)
      ctx.beginPath()
      pts.forEach((pt, i) => (i ? ctx.lineTo(...p(pt)) : ctx.moveTo(...p(pt))))
      ctx.stroke()
      ctx.globalAlpha = alpha
    },
    dot(pt, r, color) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(...p(pt), r * S, 0, Math.PI * 2)
      ctx.fill()
    },
    oval(pt, rx, ry, color) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.ellipse(...p(pt), rx * S, ry * S, 0, 0, Math.PI * 2)
      ctx.fill()
    },
    goggles(head, r, c, ry = r) {
      // Kept inside the head's outline: a band that sticks out reads as a beak.
      const [hx, hy] = p(head)
      ctx.save()
      ctx.beginPath()
      ctx.ellipse(hx, hy, r * S, ry * S, 0, 0, Math.PI * 2)
      ctx.clip()
      ctx.fillStyle = c.ink
      // The strap round the back, then the goggles across the front.
      ctx.fillRect(hx - r * S, hy - 0.012 * S, r * S, 0.03 * S)
      ctx.fillRect(hx - 0.01 * S, hy - 0.04 * S, (r + 0.02) * S, 0.085 * S)
      ctx.fillStyle = c.lens
      ctx.fillRect(hx + (r - 0.075) * S, hy - 0.025 * S, 0.035 * S, 0.025 * S)
      ctx.restore()
    },
    streamer(neck, color) {
      if (wind <= 0.05) return
      const wave = Math.sin(time * 14) * 0.05 * wind
      const wave2 = Math.sin(time * 14 - 1.3) * 0.08 * wind
      const len = 0.4 + 0.45 * wind
      pen.line(
        [
          neck,
          [neck[0] - len * 0.5, neck[1] + 0.07 + wave],
          [neck[0] - len, neck[1] + 0.06 + wave2],
        ],
        0.06,
        color
      )
    },
  }
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(screenX(v, x), screenY(v, y))
  // In flight the skis ride tips up against the line of flight, as a ski
  // jumper's do; less while diving. Drawing only: landings grade the real angle.
  ctx.rotate(-(angle + fly * (FLY_PITCH - 0.2 * tuck)))
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  skier(pen, colors)
  ctx.restore()
}

/** The skier in the page's colours. */
const skierColors = (palette: Palette): SkierColors => ({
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

/** How far the skis pitch tips up in full flight, in radians. */
const FLY_PITCH = 0.32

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
function drawGhost(ctx: CanvasRenderingContext2D, v: View, pose: GhostPose, palette: Palette) {
  if (v.riderAlpha <= 0.01) return
  const S = RIDER_SIZE * v.scale
  const px = screenX(v, pose.x)
  if (px < v.clipL - S * 2 || px > v.clipR + S * 2) return
  const alpha = v.riderAlpha * (pose.done ? 0.2 : 0.35)
  drawSkierAt(ctx, v, pose.x, pose.y, pose.angle, 0.3, silhouette(palette.muted), alpha)
  ctx.save()
  ctx.globalAlpha = v.riderAlpha * (pose.done ? 0.3 : 0.6)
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
  const boostWidth = lerp(7, 12, flow)
  for (const r of runs((p) => p.boost)) {
    drawRibbon(ctx, v, r.points, r.from, n, boostWidth, palette.accent, v.riderAlpha * 0.8)
  }
}

/**
 * The boost effect drawn on the rider (a good release or a clean landing):
 * with LOOK.boost 1, a soft round glow; the pulse ring is a Ring the engine
 * adds at the moment of the boost.
 */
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
    // Stacked faint circles, not a gradient: a gradient to "transparent"
    // passes through grey on the way.
    ctx.save()
    ctx.fillStyle = palette.accent
    ctx.globalAlpha = v.riderAlpha * 0.09 * fade
    for (let k = 0; k < 5; k++) {
      ctx.beginPath()
      ctx.arc(x, y, S * (0.3 + 0.16 * k), 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }
}

// ---------- Words ----------

/** A word that floats up over the rider and fades. `big` is for Flow. */
export type Pop = { text: string; age: number; big?: boolean }

const POP_LIFE = 1.1
const BIG_POP_LIFE = 1.6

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

// ---------- The scene ----------

export function drawScene(
  ctx: CanvasRenderingContext2D,
  v: View,
  scene: {
    ride: Ride
    /** Where to draw the rider: part-way between the last two physics steps. */
    rider: RiderPose
    trail: TrailPoint[]
    pops: Pop[]
    sparks: Spark[]
    rings: Ring[]
    streaks: Streak[]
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
) {
  const { ride, palette } = scene
  drawStreaks(ctx, scene.streaks, palette, v.riderAlpha * Math.max(scene.flow, 0.4))
  ctx.save()
  ctx.beginPath()
  ctx.rect(v.clipL, 0, v.clipR - v.clipL, ctx.canvas.height)
  ctx.clip()
  drawTerrain(ctx, v, ride.terrain, palette)
  ctx.restore()
  drawTrail(ctx, v, scene.trail, palette, scene.flow)
  if (scene.ghost) drawGhost(ctx, v, scene.ghost, palette)
  drawRings(ctx, v, scene.rings, palette)
  drawSparks(ctx, v, scene.sparks, palette)
  if (scene.cue) drawCue(ctx, v, ride, palette)
  drawBoost(ctx, v, ride, scene.rider, palette)
  drawRider(ctx, v, ride, scene.rider, scene.tuck, scene.fly ?? 0, palette)
  drawPops(ctx, v, scene.rider, scene.pops, palette)
}
