import { describe, expect, it } from 'vitest'
import { createTerrain } from './terrain'
import { createInput } from './input'
import { MAX_CATCH_UP, STEP, advance, createSim, pose, press, startClock, type Sim } from './sim'

/** Presses and releases, in ms: hold for a while, let go, again and again. */
const PRESSES: [number, boolean][] = [
  [200, true],
  [1430, false],
  [1810, true],
  [2975, false],
  [3333, true],
  [3340, false],
  [4100, true],
  [5655, false],
  [6020, true],
  [7210, false],
]

/** Plays the presses with frames every `frameMs`, until `untilMs`. */
function play(frameMs: number, untilMs: number): Sim {
  const frames = Math.round(untilMs / frameMs)
  return playFrames(
    Array.from({ length: frames }, (_, i) => (i + 1 === frames ? untilMs : (i + 1) * frameMs))
  )
}

/** Plays the presses with a frame at each time in `frames`, in ms. */
function playFrames(frames: number[]): Sim {
  const sim = createSim(createTerrain(42), 0)
  const queue = [...PRESSES]
  for (const now of frames) {
    // The browser delivers the events of a frame before the frame runs.
    while (queue.length && queue[0][0] <= now) {
      const [t, down] = queue.shift()!
      press(sim, t, down)
    }
    advance(sim, now)
  }
  return sim
}

/** Frame times until `untilMs` with gaps from 4 to 200 ms, from a seed: a janky device. */
function jitteredFrames(seed: number, untilMs: number): number[] {
  let s = seed
  const next = () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
  const frames: number[] = []
  for (let now = 0; now < untilMs;) {
    now = Math.min(untilMs, now + 4 + next() * 196)
    frames.push(now)
  }
  return frames
}

/** A ride held from the start, played in 60 Hz frames until `untilMs`. */
function heldUntil(untilMs: number): Sim {
  const sim = createSim(createTerrain(42), 0)
  press(sim, 0, true)
  for (let now = 1000 / 60; now < untilMs; now += 1000 / 60) advance(sim, now)
  advance(sim, untilMs)
  return sim
}

describe('fixed-step simulation', () => {
  it('gives the same ride at 30, 60, and 120 Hz', () => {
    const at120 = play(1000 / 120, 8000)
    const at60 = play(1000 / 60, 8000)
    const at30 = play(1000 / 30, 8000)
    expect(at120.ride.status).toBe('riding')
    expect(at60.ride.rider).toEqual(at120.ride.rider)
    expect(at30.ride.rider).toEqual(at120.ride.rider)
    expect(at60.ride.perfectReleases).toBe(at120.ride.perfectReleases)
  })

  it('gives the same ride at 10 Hz and on janky frames', () => {
    const at120 = play(1000 / 120, 8000)
    const at10 = play(100, 8000)
    expect(at10.ride.rider).toEqual(at120.ride.rider)
    expect(at10.ride.perfectReleases).toBe(at120.ride.perfectReleases)
    expect(at10.ride.flowTime).toBe(at120.ride.flowTime)
    for (const seed of [1, 2, 3]) {
      const janky = playFrames(jitteredFrames(seed, 8000))
      expect(janky.ride.rider).toEqual(at120.ride.rider)
      expect(janky.ride.perfectReleases).toBe(at120.ride.perfectReleases)
    }
  })

  it('catches up after a long frame only up to a limit, then runs in real time', () => {
    const sim = createSim(createTerrain(42), 0)
    press(sim, 0, true)
    advance(sim, 1000)
    const before = sim.ride.time
    // The tab was in the background for 3 seconds.
    advance(sim, 4000)
    expect(sim.ride.time - before).toBeLessThanOrEqual(MAX_CATCH_UP / 1000 + 1e-9)
    const after = sim.ride.time
    for (let now = 4000; now <= 4500; now += 1000 / 60) advance(sim, now)
    expect(sim.ride.time - after).toBeCloseTo(0.5, 1)
  })

  it('draws the rider part-way between the last two steps', () => {
    const ms = STEP * 1000
    const k = 240
    const atK = heldUntil(k * ms).ride.rider
    const atNext = heldUntil((k + 1) * ms).ride.rider
    const between = pose(heldUntil((k + 1.25) * ms))
    expect(between.x).toBeCloseTo(atK.x + (atNext.x - atK.x) * 0.25, 6)
    expect(between.y).toBeCloseTo(atK.y + (atNext.y - atK.y) * 0.25, 6)
  })

  it('starts the clock when play starts, with a press held from before still down', () => {
    const input = createInput()
    const sim = createSim(createTerrain(42), 0, input)
    // Pressed during the zoom in, and still held when play starts at 5 s.
    press(sim, 4000, true)
    startClock(sim, 5000)
    for (let now = 5000; now <= 6000; now += 1000 / 60) advance(sim, now)
    expect(sim.ride.status).toBe('riding')
    expect(sim.ride.time).toBeCloseTo(1, 1)
    expect(input.down).toBe(true)
  })
})
