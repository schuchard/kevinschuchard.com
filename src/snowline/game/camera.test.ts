import { describe, expect, it } from 'vitest'
import { RIDER_SIZE } from '../core/ride'
import { followZoom, framing } from './camera'

/** World units of course in view ahead of the rider. */
const ahead = (W: number, f: ReturnType<typeof framing>) => (W * (1 - f.riderAt)) / f.scale

describe('camera framing', () => {
  it('shows at least 850 units of course ahead on a phone in portrait', () => {
    const f = framing(390, 844)
    expect(ahead(390, f)).toBeGreaterThanOrEqual(850)
  })

  it('keeps the desktop framing as it was', () => {
    const f = framing(1440, 900)
    expect(f.riderAt).toBe(0.28)
    expect(f.scale).toBeCloseTo(0.9706, 4)
    expect(f.base).toBe(558)
  })

  it('pulls out on a high jump so the rider stays below the bar, then comes back in', () => {
    const H = 844
    const f = framing(390, H)
    const skyTop = 140
    /** The top of the rider on screen, for a rider `height` units over the baseline. */
    const riderTop = (height: number, zoom: number) => f.base - (height + RIDER_SIZE) * zoom
    let zoom = f.scale
    // A jump 1600 units high, from one frame to the next.
    for (let i = 0; i < 60; i++) {
      zoom = followZoom(zoom, { height: 1600, frame: f, H, skyTop, dt: 1 / 60 })
      expect(riderTop(1600, zoom)).toBeGreaterThanOrEqual(skyTop)
    }
    expect(zoom).toBeLessThan(f.scale)
    // Back on the ground: it eases back in to the normal framing.
    for (let i = 0; i < 600; i++) {
      zoom = followZoom(zoom, { height: 0, frame: f, H, skyTop, dt: 1 / 60 })
    }
    expect(zoom).toBeCloseTo(f.scale, 3)
  })

  it('pulls out before the top of a jump, so the zoom never has to stop at the bar', () => {
    const H = 900
    const f = framing(1440, H)
    const skyTop = 60
    const riderTop = (height: number, zoom: number) => f.base - (height + RIDER_SIZE) * zoom
    // A big Flow jump: up at 1085 units/s, gravity 540, so the top is about 1090 units up.
    const g = 540
    let vy = 1085
    let height = 0
    let zoom = f.scale
    const dt = 1 / 60
    let lowest = Infinity
    for (let i = 0; i < 240 && height >= 0; i++) {
      const peak = vy > 0 ? height + (vy * vy) / (2 * g) : height
      zoom = followZoom(zoom, { height, peak, frame: f, H, skyTop, dt })
      lowest = Math.min(lowest, riderTop(height, zoom) - skyTop)
      height += vy * dt - (g * dt * dt) / 2
      vy -= g * dt
    }
    // Clear of the bar all the way: the easing got there first, not the hard limit.
    expect(lowest).toBeGreaterThan(RIDER_SIZE * f.scale)
  })

  it('keeps the zoom above zero when the bar reaches below the baseline', () => {
    // A short window (DevTools docked under a phone view): the bar wraps and
    // its bottom is lower than the course baseline, so there is no room.
    const H = 200
    const f = framing(393, H)
    const skyTop = 300
    let zoom = f.scale
    for (let i = 0; i < 120; i++) {
      for (const height of [0, 40, 400]) {
        zoom = followZoom(zoom, { height, peak: height, frame: f, H, skyTop, dt: 1 / 60 })
        expect(zoom).toBeGreaterThan(0)
      }
    }
  })
})

it('opens up in Flow, and keeps the skier in view on steep descents', () => {
  const H = 800
  const frame = framing(1200, H)
  const opts = { frame, H, skyTop: 80, dt: 1 / 60, flow: 1 }
  let zoom = frame.scale
  for (let i = 0; i < 240; i++) zoom = followZoom(zoom, { ...opts, height: 0 })
  expect(zoom / frame.scale).toBeCloseTo(0.73, 2)
  const steep = followZoom(zoom, { ...opts, height: -780 })
  expect(frame.base + 780 * steep).toBeLessThan(H)
})
