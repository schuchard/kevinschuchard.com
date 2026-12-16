// The camera in Snow Line: how the course fits the screen, and how far it
// pulls out for a high jump. Pure, so tests can check the framing on any
// screen without a browser.
import { RIDER_SIZE } from '../core/ride'

/** The rider's place on screen, from the left, when the screen is wide enough. */
const RIDER_AT = 0.28
/**
 * Never closer to the left than this. On a narrow screen the rider moves left
 * to show more of the course ahead: seeing the next valley coming matters more
 * than the snow behind.
 */
const RIDER_AT_MIN = 0.15
/** The course to show ahead of the rider, in world units, when it fits. */
const AHEAD = 1000
/**
 * The zoom never goes below this part of the normal framing. On a very short
 * window the bar can reach below the baseline, and the room for the rider is
 * zero or less: a zoom from that would be negative, and the canvas throws on
 * a negative radius.
 */
const MIN_ZOOM = 0.1

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export type Framing = {
  /** Screen pixels per world unit, with the rider near the ground. */
  scale: number
  /** The screen y of the course's baseline. */
  base: number
  /** The rider's place on screen, from the left, as a part of the width. */
  riderAt: number
}

/** How the course fits a screen W by H pixels. */
export function framing(W: number, H: number): Framing {
  // Show about 1950 units of course on a wide screen (about two hills), fewer
  // on a phone so the square is not tiny, and never more height than fits.
  // Close in, like the reference: the hills take about half the screen
  // height when the rider is on them. Phones show less course.
  const scale = clamp(Math.min((H * 0.55) / 510, W / (W < 700 ? 1000 : 1400)), 0.3, 2)
  return {
    scale,
    base: Math.round(H * 0.62),
    // Keep AHEAD units of course in view ahead of the rider where the screen
    // allows it. On a phone in portrait that moves the rider to RIDER_AT_MIN.
    riderAt: clamp((W - AHEAD * scale) / W, RIDER_AT_MIN, RIDER_AT),
  }
}

/**
 * The zoom for the next frame. The camera follows the baseline, pulls back
 * for high jumps and Flow, then eases back in slowly.
 */
export function followZoom(
  zoom: number,
  o: {
    /** The rider's height over the camera's baseline, in world units. */
    height: number
    /**
     * How high the rider will get on this jump, if known. The zoom aims for
     * it, so it pulls out on the way up and the hard limit at the bar never
     * has to take over (that made the zoom follow the rider jerkily).
     */
    peak?: number
    /** Ease out in Flow even when the skis are on the ground. */
    flow?: number
    frame: Framing
    /** The screen height. */
    H: number
    /** The bottom of the bar at the top of the screen: on a phone it wraps to three lines. */
    skyTop: number
    dt: number
  }
): number {
  const { scale, base } = o.frame
  const top = Math.max(16, o.skyTop)
  const room = base - Math.max(o.H * 0.12, top + 16)
  const height = o.height + RIDER_SIZE * 2
  const aim = Math.max(o.height, o.peak ?? 0) + RIDER_SIZE * 2
  const cruising = scale * (1 - (o.flow ?? 0) * 0.27)
  const target = aim * cruising > room && aim > 0 ? room / aim : cruising
  const rate = target < zoom ? 3 : 0.9
  let next = zoom + (target - zoom) * Math.min(1, o.dt * rate)
  // Never let the rider leave the top of the screen, whatever the easing.
  if (height > 0) next = Math.min(next, (base - top) / height)
  // On a sweeping descent the rider can drop below the drifting baseline.
  // Keep the skis above the bottom edge while the camera catches up.
  if (o.height < 0) next = Math.min(next, (o.H * 0.92 - base) / -o.height)
  return Math.max(next, scale * MIN_ZOOM)
}
