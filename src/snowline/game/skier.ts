// The skier figure, apart from how it is drawn. The figure is a list of
// lines, dots, ovals, and filled shapes in pixels around the skier's boots
// (x forward, y down). draw.ts turns them into Canvas 2D pixels; another
// renderer would only need a new Ink.
import { RIDER_SIZE } from '../core/ride'
import type { RiderPose } from '../core/sim'

/** The skier is drawn larger than the physics size, so the figure reads clearly. */
export const SKIER_SCALE = 1.5

/** How far the skis pitch tips up in full flight, in radians. */
export const FLY_PITCH = 0.32

/** About the middle of the skier, which stands on the ground (or flies) at the rider's point. */
export function riderCentre(r: RiderPose): { x: number; y: number } {
  const half = RIDER_SIZE / 2
  return { x: r.x - Math.sin(r.angle) * half, y: r.y + Math.cos(r.angle) * half }
}

/** The skier's colours. One colour for all of them gives a silhouette (the ghost). */
export type SkierColors = {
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

export const silhouette = (c: string): SkierColors => ({
  ink: c,
  jacket: c,
  helmet: c,
  lens: 'transparent',
  scarf: c,
})

export type Pt = [number, number]

/**
 * What a renderer gives the skier: drawing in pixels around the boots, with
 * y down. `alpha` is already the final opacity of that part.
 */
export type Ink = {
  line: (pts: Pt[], width: number, color: string, alpha: number) => void
  dot: (pt: Pt, r: number, color: string, alpha: number) => void
  oval: (pt: Pt, rx: number, ry: number, color: string, alpha: number) => void
  shape: (pts: Pt[], color: string, alpha: number) => void
}

export type SkierPose = {
  /** 0 standing, 1 tucked. */
  tuck: number
  /** 0 on the ground, 1 high in a jump. */
  fly: number
  /** 0 to 1: how far the scarf streams. */
  wind: number
  /** Seconds, to wave the scarf. */
  time: number
  /** The skier's opacity. */
  alpha: number
}

/** The rotation to draw the skier at: the ground angle, and the ski jumper's pitch in flight. */
export function skierRotation(angle: number, tuck: number, fly: number): number {
  // In flight the skis ride tips up against the line of flight, as a ski
  // jumper's do; less while diving. Drawing only: landings grade the real angle.
  return -(angle + fly * (FLY_PITCH - 0.2 * tuck))
}

/** The skier's size in pixels at a view scale. */
export const skierPixels = (scale: number) => RIDER_SIZE * SKIER_SCALE * scale

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * A rectangle cut to an ellipse, as a polygon: goggles kept inside the head.
 * A band that sticks out of the head reads as a beak.
 */
function insideEllipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number
): Pt[] {
  const steps = 6
  const right: Pt[] = []
  const left: Pt[] = []
  for (let i = 0; i <= steps; i++) {
    const y = lerp(y0, y1, i / steps)
    const d = (y - cy) / ry
    const w = rx * Math.sqrt(Math.max(0, 1 - d * d))
    right.push([Math.min(x1, cx + w), y])
    left.push([Math.max(x0, cx - w), y])
  }
  return [...right, ...left.reverse()]
}

/**
 * The skier, a racer: a sleek blue suit, an oval race helmet with goggles, a
 * scarf, a race bib, and poles tucked back in a deep egg tuck. `S` is the
 * skier's size in pixels.
 */
export function drawSkier(ink: Ink, S: number, c: SkierColors, pose: SkierPose) {
  const { tuck, fly, wind, time, alpha } = pose
  if (alpha <= 0.01) return
  const p = ([lx, ly]: Pt): Pt => [lx * S, -ly * S]
  /**
   * A joint between its standing and tucked positions, and then toward its
   * position in flight (when given) as the skier flies.
   */
  const at = (a: Pt, b: Pt, f?: Pt): Pt => {
    const x = lerp(a[0], b[0], tuck)
    const y = lerp(a[1], b[1], tuck)
    return f ? [lerp(x, f[0], fly), lerp(y, f[1], fly)] : [x, y]
  }
  const line = (pts: Pt[], width: number, color: string, a = 1) => {
    if (color === 'transparent') return
    ink.line(pts.map(p), Math.max(1, width * S), color, alpha * a)
  }
  const dot = (pt: Pt, r: number, color: string) => ink.dot(p(pt), r * S, color, alpha)

  // In flight: legs straight, the body laid forward over the skis, arms back
  // along the sides, poles trailing.
  const knee = at([0.2, 0.42], [0.36, 0.27], [0.29, 0.18])
  const hip = at([-0.03, 0.68], [-0.12, 0.38], [0.55, 0.25])
  const shoulder = at([0.17, 0.98], [0.36, 0.56], [0.88, 0.35])
  const head = at([0.27, 1.17], [0.58, 0.64], [1.06, 0.42])
  const neck = at([0.21, 1.06], [0.47, 0.6], [0.97, 0.38])
  const elbow = at([0.34, 0.78], [0.44, 0.4], [0.64, 0.36])
  const hand = at([0.5, 0.74], [0.62, 0.48], [0.34, 0.33])
  const tip = at([-0.36, 0.04], [-0.62, 0.5], [-0.48, 0.2])
  const ankle: Pt = [0.02, 0.1]

  // The scarf, streaming back from the neck with speed.
  if (wind > 0.05) {
    const wave = Math.sin(time * 14) * 0.05 * wind
    const wave2 = Math.sin(time * 14 - 1.3) * 0.08 * wind
    const len = 0.4 + 0.45 * wind
    line(
      [neck, [neck[0] - len * 0.5, neck[1] + 0.07 + wave], [neck[0] - len, neck[1] + 0.06 + wave2]],
      0.06,
      c.scarf
    )
  }

  // The pole from the hand to its tip, with a basket near the tip.
  line([hand, tip], 0.03, c.ink)
  {
    const dx = hand[0] - tip[0]
    const dy = hand[1] - tip[1]
    const l = Math.hypot(dx, dy) || 1
    const b: Pt = [tip[0] + (dx / l) * 0.08, tip[1] + (dy / l) * 0.08]
    line(
      [
        [b[0] - (dy / l) * 0.05, b[1] + (dx / l) * 0.05],
        [b[0] + (dy / l) * 0.05, b[1] - (dx / l) * 0.05],
      ],
      0.025,
      c.ink
    )
  }

  // The far leg, a shade lighter.
  line([[ankle[0] - 0.08, ankle[1]], [knee[0] - 0.07, knee[1] + 0.02], hip], 0.14, c.jacket, 0.7)

  // The skis: one long line with an upturned tip. In flight they slide
  // forward under the boots, like a ski jumper's, so the tips reach past the head.
  const ahead = 0.3 * fly
  line(
    [
      [-0.78 + ahead, 0.035],
      [0.7 + ahead, 0.035],
      [0.85 + ahead, 0.14],
    ],
    0.06,
    c.ink
  )
  // The boot.
  line(
    [
      [ankle[0] - 0.1, 0.09],
      [ankle[0] + 0.12, 0.09],
    ],
    0.11,
    c.ink
  )
  line([ankle, knee, hip], 0.15, c.jacket)
  line([hip, shoulder], 0.27, c.jacket)
  // The race bib: a pale patch on the suit.
  const mid = (t: number): Pt => [
    hip[0] + (shoulder[0] - hip[0]) * t,
    hip[1] + (shoulder[1] - hip[1]) * t,
  ]
  line([mid(0.38), mid(0.66)], 0.13, c.lens)
  line([shoulder, elbow, hand], 0.1, c.jacket)
  dot(hand, 0.055, c.ink)

  // A race helmet, longer than it is tall, over a chin, with goggles.
  dot([head[0] + 0.06, head[1] - 0.09], 0.06, c.jacket)
  const [hx, hy] = p(head)
  const rx = 0.16 * S
  const ry = 0.125 * S
  ink.oval([hx, hy], rx, ry, c.helmet, alpha)
  // The strap round the back, then the goggles across the front.
  ink.shape(
    insideEllipse(hx, hy, rx, ry, hx - rx, hx, hy - 0.012 * S, hy + 0.018 * S),
    c.ink,
    alpha
  )
  ink.shape(
    insideEllipse(hx, hy, rx, ry, hx - 0.01 * S, hx + rx + 0.02 * S, hy - 0.04 * S, hy + 0.045 * S),
    c.ink,
    alpha
  )
  if (c.lens !== 'transparent') {
    const lx = hx + 0.085 * S
    const ly = hy - 0.025 * S
    const w = 0.035 * S
    const h = 0.025 * S
    ink.shape(
      [
        [lx, ly],
        [lx + w, ly],
        [lx + w, ly + h],
        [lx, ly + h],
      ],
      c.lens,
      alpha
    )
  }
}
