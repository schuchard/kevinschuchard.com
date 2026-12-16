// The trail, snow off the skis, sparks, rings and words above the skier
// show what the ride does. Nothing here changes the ride.
import { RIDER_SIZE, type Ride } from '../core/ride'
import type { RiderPose } from '../core/sim'
import {
  LOOK,
  riderCentre,
  stepPops,
  stepRings,
  stepSparks,
  type Pop,
  type Ring,
  type Spark,
  type Flake,
  type TrailPoint,
} from './draw'

/** Trail points kept behind the rider. */
const TRAIL = 90

export type Effects = {
  trail: TrailPoint[]
  pops: Pop[]
  sparks: Spark[]
  rings: Ring[]
  /** Snow that drifts past in Flow, in screen pixels. */
  flakes: Flake[]
  /** Counters that give out snow and powder at a rate. */
  snowClock: number
  powderClock: number
  sparkClock: number
  /** How hard the camera shakes, 0 to 1. Fades fast. */
  shake: number
}

export function createEffects(): Effects {
  return {
    trail: [],
    pops: [],
    sparks: [],
    rings: [],
    flakes: [],
    snowClock: 0,
    powderClock: 0,
    sparkClock: 0,
    shake: 0,
  }
}

/** One word over the rider at a time: a new one replaces the last. */
export function say(fx: Effects, text: string, big = false): void {
  fx.pops = [{ text, age: 0, ...(big ? { big } : {}) }]
}

/** A grain of snow thrown off the skis. `puff` throws it wider, for a landing. */
export function snow(fx: Effects, ride: Ride, x: number, y: number, speed: number, puff = false) {
  const r = ride.rider
  const back = r.grounded ? -Math.cos(r.angle) : -1
  fx.sparks.push({
    x,
    y: y + 2,
    vx: back * speed * (puff ? 0.1 : 0.25) + (Math.random() - 0.5) * (puff ? 260 : 80),
    vy: 60 + Math.random() * (puff ? 260 : 160),
    age: 0,
    life: 0.35 + Math.random() * 0.35,
    snow: true,
  })
}

function powder(fx: Effects, ride: Ride, x: number, y: number, speed: number) {
  const r = ride.rider
  fx.sparks.push({
    x: x + (Math.random() - 0.5) * 10,
    y: y + 4,
    vx: -Math.cos(r.angle) * speed * 0.12 + (Math.random() - 0.5) * 50,
    vy: 30 + Math.random() * 90,
    age: 0,
    life: 0.6 + Math.random() * 0.5,
    snow: true,
    puff: true,
  })
}

/** One slow ripple as the camera opens up. */
export function celebrate(fx: Effects) {
  fx.rings.push({ age: 0, life: 1.8, delay: 0, reach: 115 })
}

/**
 * A new best outside Flow: a fan of snow thrown up and forward.
 */
export function cheer(fx: Effects, ride: Ride) {
  const c = riderCentre(ride.rider)
  fx.rings.push({ age: 0, life: 0.7, delay: 0, reach: 90 })
  for (let i = 0; i < 22; i++) {
    // Up (y is up in the ride), from forward-up round to back-up.
    const a = Math.PI * (0.15 + 0.7 * (i / 21)) + (Math.random() - 0.5) * 0.2
    const v = 180 + Math.random() * 220
    fx.sparks.push({
      x: c.x,
      y: c.y,
      vx: Math.cos(a) * v + ride.rider.vx * 0.3,
      vy: Math.sin(a) * v,
      age: 0,
      life: 0.5 + Math.random() * 0.4,
    })
  }
}

/** The pulse ring for the glow boost effect, at a good release or a clean landing. */
export function pulse(fx: Effects) {
  if (Math.round(LOOK.boost) !== 1) return
  fx.rings.push({ age: 0, life: 0.45, delay: 0, reach: 45 })
}

/** The effects that follow a riding rider each frame: the trail, snow, and Flow sparks. */
export function followRider(
  fx: Effects,
  ride: Ride,
  drawn: RiderPose,
  hold: boolean,
  dt: number
): void {
  const r = ride.rider
  fx.trail.push({
    x: drawn.x,
    y: drawn.y,
    air: !r.grounded,
    boost: ride.boost > 0,
    held: hold,
  })
  if (fx.trail.length > TRAIL) fx.trail.shift()
  // Snow off the ski tails: more when carving with the button held.
  if (r.grounded && r.speed > 250) {
    fx.snowClock -= dt * (hold ? 70 : 25) * Math.min(1, r.speed / 900)
    while (fx.snowClock < 0) {
      fx.snowClock += 1
      snow(
        fx,
        ride,
        r.x - Math.cos(r.angle) * RIDER_SIZE * 0.75,
        r.y - Math.sin(r.angle) * RIDER_SIZE * 0.75,
        r.speed
      )
    }
    // A powder plume behind the skis: soft puffs that rise, spread, and fade.
    // More puffs the faster the skier goes, so they stay close enough to
    // blend into one plume: at a fixed rate they spread out with speed.
    fx.powderClock -= dt * (hold ? 30 : 16) * Math.min(3, r.speed / 700)
    while (fx.powderClock < 0) {
      fx.powderClock += 1
      powder(
        fx,
        ride,
        r.x - Math.cos(r.angle) * RIDER_SIZE * 0.9,
        r.y - Math.sin(r.angle) * RIDER_SIZE * 0.9,
        r.speed
      )
    }
  }
  if (ride.flow > 0) {
    // From the drawn rider, so the sparks leave it evenly every frame.
    const c = riderCentre(drawn)
    const vx = r.grounded ? r.speed * Math.cos(r.angle) : r.vx
    const vy = r.grounded ? r.speed * Math.sin(r.angle) : r.vy
    fx.sparkClock -= dt * 21
    while (fx.sparkClock < 0) {
      fx.sparkClock++
      fx.sparks.push({
        x: c.x + (Math.random() - 0.5) * RIDER_SIZE * 0.6,
        y: c.y + (Math.random() - 0.5) * RIDER_SIZE * 0.6,
        vx: vx * 0.25 + (Math.random() - 0.5) * 90,
        vy: vy * 0.08 + Math.random() * 95,
        age: 0,
        life: 0.8 + Math.random() * 0.6,
      })
    }
  }
}

/** Shakes the camera: `amount` 0 to 1. A stronger shake replaces a weaker one. */
export function shake(fx: Effects, amount: number): void {
  fx.shake = Math.max(fx.shake, Math.min(1, amount))
}

/** The camera offset for the shake now, in screen pixels. `time` is in seconds. */
export function shakeOffset(fx: Effects, time: number): [number, number] {
  if (fx.shake <= 0.001) return [0, 0]
  // Squared, so a small shake is very small. Mostly up and down, like a landing.
  const a = fx.shake * fx.shake * 9
  return [Math.sin(time * 71) * a * 0.45, Math.sin(time * 53 + 1.7) * a]
}

/** Ages every effect by dt, and drifts snow across the screen in Flow. */
export function stepEffects(fx: Effects, dt: number, flow: boolean, W: number, H: number): void {
  fx.shake *= Math.exp(-dt * 7)
  fx.pops = stepPops(fx.pops, dt)
  fx.sparks = stepSparks(fx.sparks, dt)
  fx.rings = stepRings(fx.rings, dt)
  stepFlakes(fx, dt, flow, W, H)
}

/** Near flakes drift faster. Wrap along both edges so the sky stays full. */
function stepFlakes(fx: Effects, dt: number, flow: boolean, W: number, H: number) {
  if (flow) {
    const count = Math.round(Math.min(95, Math.max(28, (W * H) / 13500)))
    while (fx.flakes.length < count)
      fx.flakes.push({ x: Math.random() * W, y: Math.random() * H, z: 0.3 + Math.random() * 1.1 })
  }
  for (const f of fx.flakes) {
    f.x -= (35 + 125 * f.z * f.z) * dt
    f.y += (15 + 35 * f.z) * dt
    if (flow && f.x < -4) f.x = W + 4
    if (flow && f.y > H + 4) f.y = -4
  }
  if (!flow) fx.flakes = fx.flakes.filter((f) => f.x >= -4 && f.y <= H + 4)
}
