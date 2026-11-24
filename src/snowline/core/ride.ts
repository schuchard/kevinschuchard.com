// The rider in Snow Line: one button, and gravity you control. Holding the
// button makes gravity much stronger. On a downhill that is free speed. On an
// uphill it costs speed, so you let go: the climb costs little, and the lip
// throws you into the air. Speed keeps building with good timing, so the ride
// gets faster, higher, and harder the better you play. Let go right at the
// bottom of a valley, after holding down the whole hill, for a boost. Land
// along a downslope for a boost. The ride is endless: R starts over.
// Pure, so tests can drive it.
import { UNITS_PER_METRE, type Terrain } from './terrain'

export const PHYSICS = {
  /**
   * Gravity on the ground with the button up. Low, so a climb costs little
   * and speed carries over from hill to hill. Low on downhills too, so a
   * rider who never presses gains nothing: only a held downhill adds speed.
   */
  gravity: 80,
  /**
   * Gravity in the air while the button is up: lower than on the ground, so a
   * jump hangs. The speed up off a crest is the same; you just come down slower.
   */
  airGravity: 540,
  /** Gravity on the ground while the button is held. */
  dive: 500,
  /**
   * Gravity in the air while the button is held: stronger than on the ground,
   * so a press brings you down onto the back of a hill when you choose.
   */
  airDive: 2200,
  /**
   * A soft ceiling on rising: upward speed above `launchKnee` eases off at
   * `launchEase` per second, so the biggest jumps top out lower. Small jumps
   * are untouched, and so is forward speed.
   */
  launchKnee: 775,
  launchEase: 6,
  /** Seconds for a press to build to full dive. Letting go is instant. */
  weightUp: 0.2,
  /**
   * The fastest fall in the air, with the button up and fully held. High
   * enough that a big jump keeps steepening on the way down, not a fixed slant.
   */
  maxFall: 800,
  maxDiveFall: 1500,
  /** Holding on an uphill also digs in: gravity along the ground is this much stronger again. */
  dig: 1.4,
  /**
   * Seconds of holding into an uphill that cost nothing extra: you can keep
   * the button down through the valley and into the climb without losing
   * speed. Longer than that, the hold digs in.
   */
  digGrace: 0.45,
  /** Air and snow drag, per second, as a fraction of speed. */
  drag: 0.02,
  /** Extra drag on horizontal speed in the air, so jumps float more than they fly forward. */
  airDrag: 0.08,
  /**
   * When slow, the dive on the ground is stronger, by up to `comeback` times
   * more at a standstill, fading to none at `comebackUntil`. So a press on
   * one downhill gets you going again after a bad landing or at the start.
   */
  comeback: 0.5,
  comebackUntil: 600,
  /** The slowest the rider goes: fast enough to fly off a crest, so even a slow ride jumps. */
  minSpeed: 380,
  /** A safety limit, not a target: drag sets the real top end. */
  maxSpeed: 2400,
  /** The speed of the first push, on the first press. */
  pushOff: 700,
  /** A landing closer than this to the ground's angle (radians), in the clean zone, is clean. */
  cleanAngle: 0.25,
  /**
   * The clean zone, as a part of the way from crest to valley: from where the
   * straight part of the downslope starts to about halfway down it. Earlier
   * is the rounded top (you clip the crest). Later leaves too little slope
   * to build speed before the next climb.
   */
  cleanFrom: 0.22,
  cleanTo: 0.58,
  cleanBoost: 1.1,
  /**
   * On a landing, the part of the speed kept whatever the angle. The rest is
   * kept by how well the angle matches the ground. At 0.7, casing an uphill at
   * 60 degrees keeps 85% of the speed: a setback, not a restart.
   */
  landKeep: 0.7,
  /** A landing further than this from the ground's angle hits hard and loses more speed. */
  thudAngle: 0.7,
  thud: 0.9,
} as const

/**
 * Letting go at the bottom of a valley. The window is in seconds (distance to
 * the bottom over speed), so it is as fair at 1500 units/s as at 300.
 */
export const RELEASE = {
  perfect: 0.07,
  good: 0.14,
  perfectBoost: 1.08,
  goodBoost: 1.03,
  /** The hold must cover at least this part of the downhill to count. */
  cover: 0.75,
  /** A downhill must drop at least this far to grade a release: bumps do not count. */
  minDrop: 100,
} as const

/**
 * Flow: `chain` perfect releases in a row give a speed kick, a higher top
 * speed, and higher jumps for `time` seconds. Good releases neither build nor
 * break the chain; a missed release resets it and ends Flow. In Flow, each
 * perfect release or any jump that lands on a downslope keeps it going.
 */
export const FLOW = {
  chain: 2,
  kick: 1.15,
  topSpeed: 1.15,
  /** In Flow, the launch limit is this much higher: you fly higher and farther. */
  lift: 1.4,
  time: 5,
  /** A landing after less air than this is a hop: it neither builds nor breaks a chain. */
  minAir: 0.35,
} as const

/** How long a boost shows on screen, in seconds. */
export const BOOST_TIME = { perfect: 1.4, good: 1, clean: 0.8 } as const

export const START_X = 120
/** The rider is a square this many units wide, the blue mark from the site header. */
export const RIDER_SIZE = 30

export type RideInput = { hold: boolean }
export type RideStatus = 'ready' | 'riding'
export type ReleaseGrade = 'perfect' | 'good' | 'miss'
export type RideEvent =
  | { type: 'launch' }
  /** jump: the distance covered in the air, in metres. */
  | { type: 'land'; clean: boolean; thud: boolean; jump: number }
  /**
   * off: how far from the bottom of the valley the release was, in seconds.
   * Below 0 is early (before the bottom), above 0 is late.
   */
  | { type: 'release'; grade: ReleaseGrade; off: number }
  | { type: 'flow' }

export type Rider = {
  /** A point on the ground (or in the air) under the middle of the square. */
  x: number
  y: number
  vx: number
  vy: number
  /**
   * Speed along the ground, while grounded: the square's real speed, so a
   * dive's momentum carries through the valley and up the next climb.
   */
  speed: number
  /** The direction of travel. */
  angle: number
  grounded: boolean
}

export type Ride = {
  terrain: Terrain
  rider: Rider
  status: RideStatus
  /** Seconds since the first press. */
  time: number
  /** The farthest point reached, in metres. */
  distance: number
  cleanLandings: number
  perfectReleases: number
  /** The farthest single jump this ride, in metres. */
  longestJump: number
  /** Where the rider last left the ground. */
  launchX: number
  /** How much of the dive is on: builds from 0 to 1 while held, 0 when let go. */
  weight: number
  /** Seconds of boost left to show: after a perfect or good release, or a clean landing. */
  boost: number
  /** Perfect releases and clean landings in a row. */
  chain: number
  /** Seconds of Flow left, 0 when not in Flow. */
  flow: number
  /** Seconds in the current Flow (0 outside Flow), and the longest Flow this ride. */
  flowTime: number
  longestFlow: number
  /** How many times this ride reached Flow. */
  flows: number
  /** Seconds in the air since the last launch. */
  airTime: number
  /** Seconds the button has been held on the current uphill. */
  uphillHeld: number
  /** The button in the last step, to see presses and releases. */
  held: boolean
  /** Seconds since the last press or release: a ride left alone is stopped at IDLE_LIMIT. */
  idle: number
  /** Where the current hold started. */
  holdFrom: number
  /** Things that happened in the last step. The caller clears them. */
  events: RideEvent[]
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/**
 * Seconds without a press or a release before a ride stops: the rider keeps
 * moving on their own, so a ride left alone would run up the distance.
 */
export const IDLE_LIMIT = 30

export function createRide(terrain: Terrain): Ride {
  return {
    terrain,
    status: 'ready',
    time: 0,
    distance: 0,
    cleanLandings: 0,
    perfectReleases: 0,
    longestJump: 0,
    launchX: START_X,
    weight: 0,
    boost: 0,
    chain: 0,
    flow: 0,
    flowTime: 0,
    longestFlow: 0,
    flows: 0,
    airTime: 0,
    uphillHeld: 0,
    held: false,
    idle: 0,
    holdFrom: START_X,
    events: [],
    rider: {
      x: START_X,
      y: terrain.heightAt(START_X),
      vx: 0,
      vy: 0,
      speed: 0,
      angle: Math.atan(terrain.slopeAt(START_X)),
      grounded: true,
    },
  }
}

/** The top speed now: higher in Flow. */
export function topSpeed(ride: Ride): number {
  return PHYSICS.maxSpeed * (ride.flow > 0 ? FLOW.topSpeed : 1)
}

/** A perfect release: builds the chain, and starts or keeps Flow. */
function nice(ride: Ride) {
  ride.chain++
  if (ride.flow > 0) {
    ride.flow = FLOW.time
  } else if (ride.chain >= FLOW.chain) {
    ride.flow = FLOW.time
    ride.flowTime = 0
    ride.flows++
    ride.rider.speed = Math.min(topSpeed(ride), ride.rider.speed * FLOW.kick)
    ride.events.push({ type: 'flow' })
  }
}

/** A missed release: the chain and Flow end. Timing is the core skill. */
function broken(ride: Ride) {
  ride.chain = 0
  ride.flow = 0
}

/** Casing a landing: one step off the chain, but Flow keeps running. */
function setback(ride: Ride) {
  ride.chain = Math.max(0, ride.chain - 1)
}

function stepGround(ride: Ride, dt: number) {
  const { terrain, rider: r } = ride
  const w = ride.weight
  const slow = Math.max(0, 1 - r.speed / PHYSICS.comebackUntil)
  const dive = PHYSICS.dive * (1 + PHYSICS.comeback * slow)
  const gravity = PHYSICS.gravity + (dive - PHYSICS.gravity) * w
  const slope = terrain.slopeAt(r.x)
  const angle = Math.atan(slope)
  // Without the dig, holding all the time would only be a heavier world, and
  // as good as timing. Holding uphill must cost more than it gave downhill,
  // after a short grace for a release a moment late.
  ride.uphillHeld = slope > 0 && w > 0 ? ride.uphillHeld + dt : 0
  const late = ride.uphillHeld > PHYSICS.digGrace
  const along =
    slope <= 0 ? gravity : late ? gravity * (1 + (PHYSICS.dig - 1) * w) : PHYSICS.gravity
  const cos = Math.cos(angle)
  r.speed = clamp(
    r.speed + (-along * Math.sin(angle) - PHYSICS.drag * r.speed) * dt,
    PHYSICS.minSpeed,
    topSpeed(ride)
  )
  // The ground bends away under a crest. The rider leaves it only when the
  // bend is sharper than the path gravity in the air would give: then the
  // flight clears the ground. With ground gravity instead, the rider took
  // tiny hops up every climb, and the stronger air gravity of each hop
  // drained speed. Holding (a strong air dive) keeps the rider on the hill.
  const curvature = terrain.bendAt(r.x) / (1 + slope * slope) ** 1.5
  const inAir = PHYSICS.airGravity + (PHYSICS.airDive - PHYSICS.airGravity) * w
  const hold = Math.max(gravity, inAir)
  if (curvature < 0 && r.speed * r.speed * -curvature > hold * cos) {
    r.angle = angle
    launch(ride)
    stepAir(ride, dt)
    return
  }
  r.x += r.speed * cos * dt
  r.y = terrain.heightAt(r.x)
  r.angle = Math.atan(terrain.slopeAt(r.x))
}

/** The upward speed a jump eases down to in the air. Much higher in Flow. */
export function launchLimit(ride: Ride): number {
  return PHYSICS.launchKnee * (ride.flow > 0 ? FLOW.lift : 1)
}

/**
 * Leaves the ground along the slope, at full speed. Height is limited in the
 * air instead (see stepAir): cutting or flattening the launch itself felt
 * like braking at the lip, and a flattened launch could clip the hill.
 */
function launch(ride: Ride) {
  const r = ride.rider
  r.grounded = false
  r.vx = r.speed * Math.cos(r.angle)
  r.vy = r.speed * Math.sin(r.angle)
  ride.launchX = r.x
  ride.airTime = 0
  ride.events.push({ type: 'launch' })
}

function stepAir(ride: Ride, dt: number) {
  const { terrain, rider: r } = ride
  const w = ride.weight
  ride.airTime += dt
  const vy0 = r.vy
  r.vy -= (PHYSICS.airGravity + (PHYSICS.airDive - PHYSICS.airGravity) * w) * dt
  // A soft ceiling: rising faster than the limit eases off quickly, so a huge
  // launch tops out at a sensible height. Forward speed is untouched.
  const limit = launchLimit(ride)
  if (r.vy > limit) r.vy -= (r.vy - limit) * Math.min(1, PHYSICS.launchEase * dt)
  // A cap on falling speed, high enough that a big jump keeps curving down
  // steeper (with the air drag on forward speed) instead of locking onto one
  // straight line, and low enough that it never rushes.
  r.vy = Math.max(r.vy, -(PHYSICS.maxFall + (PHYSICS.maxDiveFall - PHYSICS.maxFall) * w))
  r.vx -= (PHYSICS.drag + PHYSICS.airDrag) * r.vx * dt
  r.x += r.vx * dt
  // The average vertical speed over the step. Using the end speed alone drops
  // the rider twice as far as gravity does in one step, so right after a
  // launch it dipped under the ground and "landed" again, step after step.
  r.y += ((vy0 + r.vy) / 2) * dt
  r.angle = Math.atan2(r.vy, r.vx)
  const ground = terrain.heightAt(r.x)
  if (r.y > ground) return

  // Landing keeps the momentum you came down with: the whole speed, less a
  // part for an angle that does not match the ground. Dive onto a downslope
  // along its line and you carry all of it into the valley.
  const slopeAngle = Math.atan(terrain.slopeAt(r.x))
  const off = Math.abs(r.angle - slopeAngle)
  const match = Math.cos(Math.min(off, Math.PI / 2))
  let speed = Math.hypot(r.vx, r.vy) * (PHYSICS.landKeep + (1 - PHYSICS.landKeep) * match)
  const down = terrain.downhillAt(r.x)
  // Only a real jump is graded. A hop off a bump that lands a moment later
  // is not clean and not a thud: graded, it would boost speed every step.
  const flew = ride.airTime >= FLOW.minAir
  const clean =
    flew &&
    off < PHYSICS.cleanAngle &&
    down !== null &&
    down >= PHYSICS.cleanFrom &&
    down <= PHYSICS.cleanTo
  // A thud is casing: a bad angle onto flat ground or an uphill. Diving hard
  // onto a downslope is what you are meant to do, so it is never a thud.
  const thud = flew && off > PHYSICS.thudAngle && down === null
  if (clean) {
    speed *= PHYSICS.cleanBoost
    ride.cleanLandings++
    ride.boost = Math.max(ride.boost, BOOST_TIME.clean)
  }
  if (thud) speed *= PHYSICS.thud
  // Landings do not build the chain: only perfect releases do. Casing one
  // (a thud) takes a step off it.
  if (thud) setback(ride)
  // In Flow you often fly over whole valleys, with no release to time. Any
  // jump that comes down on a downslope, clean or not, keeps Flow going.
  if (flew && ride.flow > 0 && down !== null) ride.flow = FLOW.time
  r.speed = clamp(speed, PHYSICS.minSpeed, topSpeed(ride))
  r.y = ground
  r.angle = slopeAngle
  r.grounded = true
  const jump = Math.max(0, (r.x - ride.launchX) / UNITS_PER_METRE)
  ride.longestJump = Math.max(ride.longestJump, jump)
  ride.events.push({ type: 'land', clean, thud, jump })
}

/**
 * Grades a release on the ground against the valley it belongs to: the one
 * just ahead on a downhill, or the one just behind on an uphill. Not a valley
 * release (on a crest, or with too short a hold): no grade.
 */
export function gradeRelease(ride: Ride): ReleaseGrade | null {
  return timeRelease(ride)?.grade ?? null
}

/**
 * The valley a release here belongs to: the one just ahead on a downhill, or
 * the one just behind on a climb. Null on a crest, or where the drop is a bump.
 */
export function releaseValley(
  ride: Ride
): { crest: { x: number; y: number }; valley: { x: number; y: number } } | null {
  const { terrain, rider: r } = ride
  const pts = terrain.points
  const i = terrain.indexAt(r.x)
  const a = pts[i]
  const b = pts[i + 1]
  let crest: { x: number; y: number }
  let valley: { x: number; y: number }
  if (b && b.y < a.y) {
    crest = a
    valley = b
  } else if (i > 0 && a.y < pts[i - 1].y) {
    crest = pts[i - 1]
    valley = a
  } else {
    return null
  }
  if (crest.y - valley.y < RELEASE.minDrop) return null
  return { crest, valley }
}

/** The grade of a release here, and how far from the bottom it is in seconds (below 0: early). */
function timeRelease(ride: Ride): { grade: ReleaseGrade; off: number } | null {
  const r = ride.rider
  const found = releaseValley(ride)
  if (!found) return null
  const { crest, valley } = found
  const downhill = valley.x - crest.x
  const covered = (valley.x - Math.max(ride.holdFrom, crest.x)) / downhill
  if (covered < RELEASE.cover) return null
  const off = (r.x - valley.x) / Math.max(r.speed, 1)
  const away = Math.abs(off)
  const grade = away <= RELEASE.perfect ? 'perfect' : away <= RELEASE.good ? 'good' : 'miss'
  return { grade, off }
}

function release(ride: Ride) {
  const timing = timeRelease(ride)
  if (!timing) return
  const { grade, off } = timing
  const r = ride.rider
  if (grade === 'perfect') {
    r.speed = Math.min(topSpeed(ride), r.speed * RELEASE.perfectBoost)
    ride.perfectReleases++
    ride.boost = Math.max(ride.boost, BOOST_TIME.perfect)
    nice(ride)
  } else if (grade === 'good') {
    r.speed = Math.min(topSpeed(ride), r.speed * RELEASE.goodBoost)
    ride.boost = Math.max(ride.boost, BOOST_TIME.good)
    // A good release neither builds nor breaks the chain.
  } else {
    broken(ride)
  }
  ride.events.push({ type: 'release', grade, off })
}

/** Moves the ride forward by dt seconds. Mutates the ride, for speed in the game loop. */
export function stepRide(ride: Ride, input: RideInput, dt: number): void {
  if (ride.status === 'ready') {
    if (!input.hold) return
    ride.status = 'riding'
    ride.rider.speed = PHYSICS.pushOff
  }
  ride.time += dt
  ride.boost = Math.max(0, ride.boost - dt)
  if (ride.flow > 0) {
    ride.flowTime += dt
    ride.longestFlow = Math.max(ride.longestFlow, ride.flowTime)
    ride.flow = Math.max(0, ride.flow - dt)
    if (ride.flow === 0) ride.chain = 0
    // The boost trail stays on through Flow.
    ride.boost = Math.max(ride.boost, 0.3)
  }
  ride.idle = input.hold === ride.held ? ride.idle + dt : 0
  if (input.hold && !ride.held) ride.holdFrom = ride.rider.x
  if (!input.hold && ride.held && ride.rider.grounded) release(ride)
  ride.held = input.hold
  ride.weight = input.hold ? Math.min(1, ride.weight + dt / PHYSICS.weightUp) : 0
  if (ride.rider.grounded) stepGround(ride, dt)
  else stepAir(ride, dt)
  ride.distance = Math.max(ride.distance, (ride.rider.x - START_X) / UNITS_PER_METRE)
}
