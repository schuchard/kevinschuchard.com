// PROTOTYPE, throwaway. Do not ship.
//
// Question: what should the valley cue and the miss feedback look like?
// Three variants, switched with the bar at the bottom (or ← and →) in the
// dev server only. The cue shows on every valley here, while you hold: the
// show/hide rule is a separate logic prototype (core/prototype-cue-rule.html).
//
//   A  Flag at the bottom   A flag stands at the valley bottom. A miss says "Late" or "Early".
//   B  Window on the snow   The perfect and good stretches are drawn on the ground.
//                           A miss says "Late 0.12 s": how far off, in time.
//   C  Ring on the rider    A ring around the skier closes as the valley nears and fills
//                           at the moment to let go. Every graded release shows a small
//                           early | perfect | late meter with a tick where you let go.
import { RELEASE, type Ride } from '../core/ride'
import type { RiderPose } from '../core/sim'
import { riderCentre, screenX, screenY, type Palette, type View } from './draw'

export const VARIANTS = [
  { key: 'A', name: 'Flag at the bottom' },
  { key: 'B', name: 'Window on the snow' },
  { key: 'C', name: 'Ring on the rider' },
] as const
export type VariantKey = (typeof VARIANTS)[number]['key']

const STORE = 'snowline:proto-variant'
const isKey = (k: unknown): k is VariantKey => VARIANTS.some((v) => v.key === k)

let current: VariantKey = (() => {
  if (!import.meta.env.DEV || typeof window === 'undefined') return 'A'
  const fromUrl = new URLSearchParams(window.location.search).get('variant')
  if (isKey(fromUrl)) return fromUrl
  try {
    const saved = window.sessionStorage.getItem(STORE)
    if (isKey(saved)) return saved
  } catch {
    /* no storage */
  }
  return 'A'
})()

/** The variant on show, or null outside the dev server (the prototype is off). */
export const variant = (): VariantKey | null => (import.meta.env.DEV ? current : null)

export function setVariant(k: VariantKey) {
  current = k
  try {
    window.sessionStorage.setItem(STORE, k)
  } catch {
    /* no storage */
  }
}

/** The valley a release here belongs to: the one ahead on a downhill, or just behind on a climb. */
function valleyFor(ride: Ride): { x: number; y: number } | null {
  const pts = ride.terrain.points
  const x = ride.rider.x
  const i = ride.terrain.indexAt(x)
  const a = pts[i]
  const b = pts[i + 1]
  let crest, valley
  if (b && b.y < a.y) {
    crest = a
    valley = b
  } else if (i > 0 && a.y < pts[i - 1].y) {
    crest = pts[i - 1]
    valley = a
  } else return null
  if (crest.y - valley.y < RELEASE.minDrop) return null
  return valley
}

/** Seconds to the valley bottom: above 0 before it, below 0 past it. */
function toGo(ride: Ride, valley: { x: number }) {
  return (valley.x - ride.rider.x) / Math.max(ride.rider.speed, 1)
}

/** Where the last release landed in time, for variant C's meter. */
let meter: { off: number; age: number } | null = null

/** Call on each graded release. Returns the word to show for a miss, or null to keep the game's own word. */
export function onRelease(ride: Ride, grade: 'perfect' | 'good' | 'miss'): string | null {
  const v = variant()
  const valley = valleyFor(ride)
  // Signed: below 0 is early (before the bottom), above 0 is late.
  const off = valley ? -toGo(ride, valley) : 0
  if (v === 'C') meter = { off, age: 0 }
  if (grade !== 'miss' || !v) return null
  const side = off < 0 ? 'Early' : 'Late'
  if (v === 'B') return `${side} ${Math.abs(off).toFixed(2)} s`
  return side
}

/** Draws the variant's cue. Call after the ground is drawn, before the skier. */
export function drawTeach(
  ctx: CanvasRenderingContext2D,
  v: View,
  ride: Ride,
  at: RiderPose,
  palette: Palette,
  dt: number
) {
  const k = variant()
  if (!k || ride.status !== 'riding' || v.riderAlpha < 0.5) return
  if (meter) {
    meter.age += dt
    if (meter.age > 1.4) meter = null
  }
  const valley = valleyFor(ride)
  const showing = ride.held && ride.rider.grounded && valley !== null
  const t = valley ? toGo(ride, valley) : Infinity
  ctx.save()
  if (k === 'A' && showing) drawFlag(ctx, v, valley!, Math.abs(t) <= RELEASE.perfect, palette)
  if (k === 'B' && showing) drawWindow(ctx, v, ride, valley!, palette)
  if (k === 'C') {
    if (showing && t > -RELEASE.good) drawRing(ctx, v, at, t, palette)
    if (meter) drawMeter(ctx, v, at, meter, palette)
  }
  ctx.restore()
}

function drawFlag(
  ctx: CanvasRenderingContext2D,
  v: View,
  valley: { x: number; y: number },
  now: boolean,
  p: Palette
) {
  const x = screenX(v, valley.x)
  const y = screenY(v, valley.y)
  const h = 34
  ctx.strokeStyle = p.fg
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x, y - h)
  ctx.stroke()
  ctx.fillStyle = p.accent
  ctx.globalAlpha = now ? 1 : 0.55
  const w = now ? 20 : 14
  ctx.beginPath()
  ctx.moveTo(x, y - h)
  ctx.lineTo(x + w, y - h + 6)
  ctx.lineTo(x, y - h + 12)
  ctx.closePath()
  ctx.fill()
}

function drawWindow(
  ctx: CanvasRenderingContext2D,
  v: View,
  ride: Ride,
  valley: { x: number },
  p: Palette
) {
  const speed = Math.max(ride.rider.speed, 1)
  const stretch = (seconds: number, colour: string, width: number, alpha: number) => {
    const from = valley.x - seconds * speed
    const to = valley.x + seconds * speed
    ctx.strokeStyle = colour
    ctx.globalAlpha = alpha
    ctx.lineWidth = width
    ctx.lineCap = 'round'
    ctx.beginPath()
    for (let i = 0; i <= 24; i++) {
      const x = from + ((to - from) * i) / 24
      const sx = screenX(v, x)
      const sy = screenY(v, ride.terrain.heightAt(x)) - width / 2
      if (i === 0) ctx.moveTo(sx, sy)
      else ctx.lineTo(sx, sy)
    }
    ctx.stroke()
  }
  stretch(RELEASE.good, p.muted, 5, 0.6)
  stretch(RELEASE.perfect, p.accent, 7, 0.9)
}

function drawRing(ctx: CanvasRenderingContext2D, v: View, at: RiderPose, t: number, p: Palette) {
  const c = riderCentre(at)
  const x = screenX(v, c.x)
  const y = screenY(v, c.y)
  const near = 24
  const inWindow = Math.abs(t) <= RELEASE.perfect
  // Closes from wide to tight over the last 0.6 s before the bottom.
  const r = near + Math.max(0, Math.min(t, 0.6)) * 90
  ctx.strokeStyle = inWindow ? p.accent : p.muted
  ctx.lineWidth = inWindow ? 3 : 1.5
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.stroke()
  if (inWindow) {
    ctx.fillStyle = p.accent
    ctx.globalAlpha = 0.18
    ctx.fill()
  }
}

function drawMeter(
  ctx: CanvasRenderingContext2D,
  v: View,
  at: RiderPose,
  m: { off: number; age: number },
  p: Palette
) {
  const c = riderCentre(at)
  const x = screenX(v, c.x)
  const y = screenY(v, c.y) + 34
  const half = 46
  /** Seconds to pixels: the good window fills the meter. */
  const px = (s: number) => (Math.max(-1.5, Math.min(1.5, s / RELEASE.good)) * half) / 1.5
  ctx.globalAlpha = Math.min(1, 3 * (1 - m.age / 1.4))
  ctx.fillStyle = p.muted
  ctx.fillRect(x - half, y, half * 2, 2)
  ctx.fillStyle = p.accent
  ctx.fillRect(x + px(-RELEASE.perfect), y - 1, px(RELEASE.perfect) * 2, 4)
  ctx.fillStyle = p.fg
  ctx.fillRect(x + px(m.off) - 1, y - 6, 2, 14)
  ctx.font = '500 10px "Mona Sans Variable", Helvetica, Arial, sans-serif'
  ctx.fillStyle = p.muted
  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'
  ctx.fillText('early', x - half, y + 8)
  ctx.textAlign = 'right'
  ctx.fillText('late', x + half, y + 8)
}
