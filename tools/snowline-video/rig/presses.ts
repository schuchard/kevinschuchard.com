// Plans the ride in the video: a run with near-perfect timing on one course,
// worked out on the game's own physics. Writes presses.json: the times (ms,
// from the first press) when the button goes down or up.
import { writeFileSync } from 'node:fs'
import { createTerrain } from '@/snowline/core/terrain'
import { courseFromCode } from '@/snowline/core/course'
import { createSim, press, advance, STEP } from '@/snowline/core/sim'
import { releaseValley, stepRide, type Ride } from '@/snowline/core/ride'

const CODE = process.argv[2] ?? '10-2026-11-24'
const SECONDS = Number(process.argv[3] ?? 18)
const course = courseFromCode(CODE, new Date('2026-11-24T12:00:00'))
const terrain = createTerrain(course.seed)
const sim = createSim(terrain, 0)
const stepMs = STEP * 1000
let held = false
const presses: { t: number; down: boolean }[] = []
const events: string[] = []
const clone = (r: Ride): Ride => ({ ...r, rider: { ...r.rider }, events: [] })
/**
 * In the air: a dive plan for this jump, as steps from now. Hold over
 * [p, q), let go, then hold again from r on to the valley. The plan lands
 * clean (on the downslope, along its line), does not bounce off again, and
 * keeps the hold covering the downhill so the release at the bottom grades.
 * Tries plans on a copy of the ride.
 */
type Plan = { p: number; q: number; r: number }
const G = 3
function score(ride: Ride, plan: Plan): number {
  const r = clone(ride)
  let n = 0
  const holdAt = (k: number) => (k >= plan.p && k < plan.q) || k >= plan.r
  while (!r.rider.grounded && n < 600) {
    stepRide(r, { hold: holdAt(n) }, STEP)
    n++
  }
  const land = r.events.find((e) => e.type === 'land')
  if (!land || land.type !== 'land') return -Infinity
  // Holding from r on to the valley: the hold must be on when it lands.
  if (!holdAt(n - 1)) return -Infinity
  const down = terrain.downhillAt(r.rider.x)
  let s = land.clean ? 1000 : down !== null ? 200 : 0
  if (down !== null) s -= Math.abs(down - 0.4) * 300
  const v = releaseValley(r)
  if (v) {
    const covered = (v.valley.x - Math.max(r.holdFrom, v.crest.x)) / (v.valley.x - v.crest.x)
    if (covered < 0.8) s -= 600
  } else s -= 300
  // No bounce: keep holding to the valley (up to 0.6 s); leaving the ground again is a fail.
  r.events.length = 0
  // Only until the bottom of the valley: the launch off the next hill is the ride, not a bounce.
  const bottom = v ? v.valley.x : r.rider.x
  for (let k = 0; k < 72 && r.rider.grounded && r.rider.x < bottom; k++)
    stepRide(r, { hold: true }, STEP)
  if (!r.rider.grounded) s -= 2000
  return s
}
function planDive(ride: Ride): Plan {
  // How long the jump lasts with no press: plans live inside it.
  const free = clone(ride)
  let L = 0
  while (!free.rider.grounded && L < 600) {
    stepRide(free, { hold: false }, STEP)
    L++
  }
  let best: Plan = { p: L, q: L, r: 0 }
  let bestScore = -Infinity
  for (let p = 0; p <= L; p += G)
    for (let q = p; q <= L; q += G)
      for (let r = q; r <= L; r += G) {
        if (q === p && r !== p) continue // a plan with no first dive is the same as p = r
        const plan = { p, q, r }
        const s = score(ride, plan)
        if (s > bestScore) {
          bestScore = s
          best = plan
        }
      }
  return best
}
let plan: Plan = { p: 0, q: 0, r: 0 }
let airStep = 0
let wasGrounded = true
for (let i = 1; i <= SECONDS / STEP; i++) {
  const r = sim.ride.rider
  let hold: boolean
  if (sim.ride.status === 'ready') hold = true
  else if (!r.grounded) {
    if (wasGrounded) {
      plan = planDive(sim.ride)
      airStep = 0
    }
    hold = (airStep >= plan.p && airStep < plan.q) || airStep >= plan.r
    airStep++
  } else {
    // On the ground: hold down the hill, let go at the bottom of the valley.
    const v = releaseValley(sim.ride)
    hold = terrain.slopeAt(r.x) < 0 && !(v && r.x >= v.valley.x)
  }
  wasGrounded = r.grounded && sim.ride.status !== 'ready'
  if (hold !== held) {
    // A quarter step into the step, never on its half-step boundary, where rounding can move it to the next step.
    const t = i * stepMs - stepMs * 0.75
    press(sim, t, hold)
    presses.push({ t, down: hold })
    held = hold
  }
  advance(sim, i * stepMs, (ride) => {
    for (const e of ride.events)
      events.push(
        `${(i * STEP).toFixed(2)}s ${e.type} ${'grade' in e ? e.grade : ''}${e.type === 'land' ? (e.clean ? 'clean' : e.thud ? 'thud' : 'plain') + ' down=' + (terrain.downhillAt(ride.rider.x)?.toFixed(2) ?? '-') : ''}`
      )
    ride.events.length = 0
  })
}
writeFileSync(
  new URL('./presses.json', import.meta.url),
  JSON.stringify({ code: CODE, seconds: SECONDS, presses, events }, null, 1)
)
console.log(
  course.code,
  sim.ride.distance.toFixed(0) + 'm',
  'flows',
  sim.ride.flows,
  'clean',
  sim.ride.cleanLandings,
  'perfect',
  sim.ride.perfectReleases,
  'longestFlow',
  sim.ride.longestFlow.toFixed(1),
  'presses',
  presses.length
)
console.log(events.join('\n'))
