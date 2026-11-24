// Replays presses.json on the game's sim the way the page does (presses on the
// timeline, then frames at 60 fps) and prints the ride once a second, in video
// time. Compare it with the HUD lines that capture.mjs prints: when they
// differ, the page did not ride the plan.
//
//   pnpm replay
import { readFileSync } from 'node:fs'
import { createTerrain } from '@/snowline/core/terrain'
import { courseFromCode } from '@/snowline/core/course'
import { createSim, press, advance } from '@/snowline/core/sim'

const plan = JSON.parse(readFileSync(new URL('./presses.json', import.meta.url), 'utf8'))
const timing = JSON.parse(readFileSync(new URL('./timing.json', import.meta.url), 'utf8'))
const course = courseFromCode(plan.code, new Date())
const sim = createSim(createTerrain(course.seed), 0)
for (const p of plan.presses) press(sim, p.t, p.down)

const frameMs = 1000 / 60
const rideStart = timing.rideStart ?? 3.7
for (let f = 0; f * frameMs <= plan.seconds * 1000; f++) {
  advance(sim, f * frameMs, (ride) => {
    ride.events.length = 0
  })
  const video = rideStart + (f * frameMs) / 1000
  // On whole seconds of video, like the capture's HUD lines.
  if (Math.abs(video * 60 - Math.round(video) * 60) < 0.5) {
    const r = sim.ride
    console.log(
      `${Math.round(video).toFixed(1)}s ${r.distance.toFixed(0)} m, Flow ${r.flowTime.toFixed(1)} s, best flow ${r.longestFlow.toFixed(1)} s`
    )
  }
}
