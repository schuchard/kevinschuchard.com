// The Snow Line game loop: input, the physics clock (core/sim), the camera, and the
// zoom between the page and the game. The zoom moves the page (a CSS
// transform) and the canvas with one mapping, so the page rule and the drawn
// ground stay on top of each other while the page fades out.
import { FLOW, IDLE_LIMIT, PHYSICS, launchLimit, type Ride, type RideStatus } from '../core/ride'
import {
  STEP,
  advance,
  createSim,
  pose,
  press,
  startClock,
  type RiderPose,
  type Sim,
} from '../core/sim'
import {
  finishRecording,
  ghostAt,
  playGhost,
  record,
  startRecording,
  type Ghost,
} from '../core/ghost'
import { courseFromCode, todaysCourse, type Course } from '../core/course'
import { createTerrain } from '../core/terrain'
import { createInput, holdForStep } from '../core/input'
import { afterRelease, cueOn, releaseWord, startCue } from '../core/cue'
import { drawScene, type View } from './draw'
import { followZoom, framing, type Framing } from './camera'
import {
  celebrate,
  cheer,
  createEffects,
  followRider,
  pulse,
  say,
  shake,
  shakeOffset,
  snow,
  stepEffects,
} from './effects'
import { readPalette } from './palette'
import { clearProgress, readGhost, readRecord, saveGhost, writeRecord } from './storage'
import { createSound } from './sound'
import { runProperties, type Records, type RideEnd } from '../core/stats'

export type LineRect = { left: number; right: number; y: number }
export type Phase = 'intro' | 'play' | 'reset' | 'outro'
export type Hud = {
  distance: number
  /** The farthest ride, in metres. */
  best: number
  /** The farthest single jump, in metres. */
  bestJump: number
  /** The farthest jump this ride. */
  jump: number
  status: RideStatus
  newBest: boolean
  newBestJump: boolean
  /** This ride set a new longest Flow. */
  newBestFlow: boolean
  flow: boolean
  /** Perfect releases in a row, and how many it takes to reach Flow. */
  chain: number
  chainNeeded: number
  /** The part of Flow time left, 0 to 1. */
  flowLeft: number
  /** Seconds in the current Flow, and the longest Flow ever, in seconds. */
  flowTime: number
  bestFlow: number
  course: Course
  /** The ride is close to the idle limit: ask if anyone is there. */
  stillThere: boolean
  /** The last ride stopped because it was left alone. */
  stopped: boolean
}

/** Seconds before the idle limit when the warning shows. */
const IDLE_WARNING = 8

export type Track = (event: string, props: Record<string, unknown>, leaving: boolean) => void

export type EngineOptions = {
  canvas: HTMLCanvasElement
  backdrop: HTMLElement
  /** The element that zooms with the rule: the page wrapper. */
  page: HTMLElement | null
  /** Where the rule is on screen now. */
  measureLine: () => LineRect
  /**
   * The screen y where open sky starts: the bottom of the bar over the game.
   * The camera keeps the rider below it. None: the top of the screen.
   */
  measureSkyTop?: () => number
  /** The screen x where the zoom starts: the point that was clicked. */
  originX: number
  reducedMotion: boolean
  /** A course code from a shared link. None: today's course. */
  course?: string
  /** Sends a product event (a ride that ended). `leaving`: the page is closing. */
  track?: Track
  onHud: (hud: Hud) => void
  onPhase: (phase: Phase) => void
  onExit: () => void
  /** M was pressed: the game asks the page to switch sound on or off. */
  onSoundKey: () => void
}

export type Engine = {
  /** Zooms back out to the page. Resolves when the page is back. */
  close: () => Promise<void>
  /** Starts a new ride on the same course (what R does). */
  restart: () => void
  /**
   * Forgets the records, the ghosts, and the valley cue's count, as on a
   * first visit, and starts a new ride. The ride in progress is still
   * reported, then forgotten with the rest.
   */
  resetProgress: () => void
  /** Sound on or off. Call from a click or key, so the browser lets audio start. */
  setSound: (on: boolean) => void
  destroy: () => void
}

const INTRO = 1.15
const OUTRO = 0.85
const SINK = 0.26
const GROW = 0.5
/** How far the page zooms in. */
const ZOOM = 2.6
/** A jump shorter than this is a hop: no label for a new best. */
const NOTABLE_JUMP = 8

const HOLD = ['Space', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS']
const GAME_KEYS = new Set([...HOLD, 'Enter'])

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const smooth = (a: number, b: number, t: number) => {
  const x = clamp((t - a) / (b - a), 0, 1)
  return x * x * (3 - 2 * x)
}

export function startEngine(o: EngineOptions): Engine {
  const ctx = o.canvas.getContext('2d')
  if (!ctx) throw new Error('Snow Line needs a 2D canvas')
  let palette = readPalette()
  // The theme can change mid-game (the toggle in the bar): read the colours again.
  const themeWatch = new MutationObserver(() => {
    palette = readPalette()
  })
  themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

  let W = 0
  let H = 0
  let dpr = 1
  /** How the course fits the screen (see camera.ts). */
  let fit: Framing = framing(1, 1)
  function resize() {
    W = window.innerWidth
    H = window.innerHeight
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    o.canvas.width = Math.round(W * dpr)
    o.canvas.height = Math.round(H * dpr)
    fit = framing(W, H)
  }
  resize()
  /** The zoom now: it pulls out when the rider flies high. */
  let zoom = fit.scale
  /**
   * The world height the camera centres on: the course's overall height under
   * the rider (smooth across whole runs, so it does not bob with each hill).
   */
  let camBase = 0

  // One course a day, so the ghost of your best ride runs the same hills.
  // A shared link fixes the course; otherwise it is today's, and moves on at midnight.
  let course = courseFromCode(o.course, new Date())
  let seed = course.seed
  // Presses and releases outlive a ride: a press held through the reset starts the next one.
  const input = createInput()
  let sim: Sim = createSim(createTerrain(seed), performance.now(), input)
  let ride: Ride = sim.ride
  /** Where the rider is drawn this frame: part-way between the last two steps. */
  let drawn: RiderPose = pose(sim)
  let ghost = readGhost(seed)
  /** The ghost playing: it replays its presses on its own copy of the course. */
  const runOf = (g: Ghost | null) => (g ? playGhost(g, createTerrain(g.seed)) : null)
  let ghostRun = runOf(ghost)
  let recording = startRecording(seed)
  let fx = createEffects()
  /** The skier's pose: 0 standing, 1 tucked. Eases toward the button. */
  let tuck = 0
  /** The flying pose, 0 to 1: opens as a jump climbs, folds before the landing. */
  let fly = 0
  /** How strongly Flow shows, 0 to 1. Eases in and out. */
  let flowShow = 0
  let best = readRecord('best')
  let bestJump = readRecord('bestJump')
  let newBest = false
  let newBestJump = false
  let newBestFlow = false
  /** The longest single Flow, in seconds, kept like the best jump. */
  let bestFlow = readRecord('bestFlow')
  /**
   * The valley cue (core/cue.ts): on for new players and after a run of
   * misses. Perfect releases are kept in the browser; the run of misses lasts
   * while the game is open.
   */
  let cue = startCue(readRecord('perfects'))
  /** Flow was on at the last step: its end is when a new best is checked. */
  let wasFlow = false
  /** The records when this ride started, to tell which ones it beat. */
  const records = (): Records => ({ distance: best, jump: bestJump, flow: bestFlow })
  let before = records()
  let soundOn = false

  // The zoomed page reaches past the window. Clip it, or a phone widens its
  // layout viewport to fit it. `clip` does not make a scroll container, so the
  // sticky header still works.
  const clipBox = o.page?.parentElement ?? null
  const clipBefore = clipBox?.style.overflow ?? ''
  if (clipBox) clipBox.style.overflow = 'clip'
  function unclip() {
    if (clipBox) clipBox.style.overflow = clipBefore
  }

  // The rule on the page, and the point on it where the zoom starts.
  let line = o.measureLine()
  const originFrac = clamp((o.originX - line.left) / Math.max(1, line.right - line.left), 0, 1)
  let pageBox = o.page?.getBoundingClientRect() ?? null

  let phase: Phase = 'intro'
  let phaseT = 0
  let swapped = false
  let finish: (() => void) | null = null
  let closing: Promise<void> | null = null

  function setPhase(next: Phase) {
    phase = next
    phaseT = 0
    o.onPhase(next)
  }

  function clearPage() {
    if (!o.page) return
    o.page.style.transform = ''
    o.page.style.transformOrigin = ''
    o.page.style.visibility = ''
    o.page.style.willChange = ''
  }

  // Off until the page turns it on (the Sound toggle, or M).
  const sound = createSound()

  // ---------- Input: one button ----------
  const keys = new Set<string>()
  let pointers = 0
  const down = () => HOLD.some((c) => keys.has(c)) || pointers > 0
  // Each press and release goes on a timeline with the time it happened, so a
  // release is graded where the rider was then, not at the next frame.
  /** The button for the visuals (tuck, snow, sound): the last step's. */
  let hold = false
  /**
   * When an event happened, on the same clock as the frame time. A browser
   * with an old-style timestamp (or none) gets the time now.
   */
  function eventTime(e: Event): number {
    const now = performance.now()
    const t = e.timeStamp
    return t > 0 && t <= now && now - t < 1000 ? t : now
  }
  /** Runs a change to the keys or pointers, and puts any change of the button on the timeline. */
  function change(t: number, apply: () => void) {
    apply()
    press(sim, t, down())
  }
  /**
   * Keeps what this ride earned: the best run, the longest Flow if it ends in
   * Flow, and the ghost if it went farther than the last one. Then reports the
   * ride. Runs when the ride ends (R, Close, or leaving the page), once per
   * ride.
   */
  let kept = false
  function keepRide(ended: RideEnd) {
    if (kept || ride.status === 'ready') return
    kept = true
    const metres = Math.floor(ride.distance)
    if (metres > best) {
      best = metres
      newBest = true
      writeRecord('best', best)
    }
    const flowSeconds = ride.flow > 0 ? Math.round(ride.flowTime * 10) / 10 : 0
    if (flowSeconds > bestFlow) {
      bestFlow = flowSeconds
      writeRecord('bestFlow', bestFlow)
    }
    if (ride.distance > (ghost?.distance ?? 0) && recording.steps > 1) {
      ghost = finishRecording(recording, ride)
      saveGhost(ghost)
    }
    o.track?.(
      'snowline_run',
      runProperties(ride, {
        before,
        after: records(),
        ended,
        course: course.code,
        shared: !course.daily,
        sound: soundOn,
      }),
      ended === 'leave'
    )
  }
  /** Closing the tab mid-ride still counts the ride. */
  const onPageHide = () => keepRide('leave')

  /** The last ride was stopped for being left alone: the start message says so. */
  let stopped = false

  function endRide(ended: RideEnd) {
    keepRide(ended)
    stopped = ended === 'idle'
    swapped = false
    setPhase('reset')
  }

  function restart() {
    if (phase !== 'play') return
    endRide('restart')
  }

  function resetProgress() {
    // Report the ride in progress (it is also saved), then forget it all.
    keepRide('restart')
    clearProgress()
    best = 0
    bestJump = 0
    bestFlow = 0
    ghost = null
    ghostRun = null
    cue = startCue(0)
    before = records()
    stopped = false
    // A new ride, as R does. Not yet in play (the zoom in): the ride is
    // still ready, so it starts clean anyway.
    if (phase === 'play') {
      swapped = false
      setPhase('reset')
    }
  }

  function onKeyDown(e: KeyboardEvent) {
    sound.unlock()
    if (e.key === 'Escape') {
      e.preventDefault()
      o.onExit()
      return
    }
    // Space and Enter on the Close button press the button.
    if (e.target instanceof HTMLButtonElement && (e.code === 'Space' || e.code === 'Enter')) return
    // Keys on a slider or other field in the tuning panel are for that field.
    if (e.target instanceof HTMLInputElement) return
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (GAME_KEYS.has(e.code)) e.preventDefault()
    if (!e.repeat) {
      if (e.code === 'KeyR') restart()
      else if (e.code === 'KeyM') o.onSoundKey()
    }
    change(eventTime(e), () => keys.add(e.code))
  }
  function onKeyUp(e: KeyboardEvent) {
    change(eventTime(e), () => keys.delete(e.code))
  }
  function onPointerDown(e: PointerEvent) {
    sound.unlock()
    if (e.button !== 0) return
    o.canvas.setPointerCapture(e.pointerId)
    change(eventTime(e), () => pointers++)
  }
  // A touch on the canvas is a game input, not a page gesture: stop the long
  // press callout (copy, look up), the text loupe, and double-tap zoom on iOS.
  // Pointer events still fire. Only the canvas, so the bar buttons still click.
  function onTouchStart(e: TouchEvent) {
    e.preventDefault()
  }
  function onNoDefault(e: Event) {
    e.preventDefault()
  }
  function onPointerUp(e: PointerEvent) {
    change(eventTime(e), () => (pointers = Math.max(0, pointers - 1)))
  }
  function onBlur() {
    change(performance.now(), () => {
      keys.clear()
      pointers = 0
    })
  }
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', onBlur)

  // ---------- The mouse pointer ----------
  // With a mouse, the pointer hides when a ride starts, and shows again when
  // the mouse moves. A touch screen has no pointer to hide.
  const root = o.canvas.parentElement
  const mouse = window.matchMedia('(pointer: fine)').matches
  function hidePointer(hide: boolean) {
    root?.classList.toggle('is-pointer-hidden', hide)
  }
  function onMouseMove(e: PointerEvent) {
    // Moves of 0: the browser checking what is under a still pointer.
    if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) hidePointer(false)
  }
  window.addEventListener('pointermove', onMouseMove)
  window.addEventListener('resize', resize)
  window.addEventListener('pagehide', onPageHide)
  o.canvas.addEventListener('pointerdown', onPointerDown)
  o.canvas.addEventListener('pointerup', onPointerUp)
  o.canvas.addEventListener('pointercancel', onPointerUp)
  o.canvas.addEventListener('touchstart', onTouchStart, { passive: false })
  o.canvas.addEventListener('contextmenu', onNoDefault)
  document.addEventListener('selectstart', onNoDefault)
  window.getSelection()?.removeAllRanges()

  // ---------- Views ----------
  function playView(rise: number): View {
    const [jx, jy] = shakeOffset(fx, performance.now() / 1000)
    return {
      ax: drawn.x,
      ay: camBase,
      sx: W * (fit.riderAt + (o.reducedMotion ? 0 : 0.09 * flowShow)) + jx,
      sy: fit.base + jy,
      scale: zoom,
      rise,
      clipL: 0,
      clipR: W,
      lineWidth: 1.5,
      riderAlpha: rise,
    }
  }

  /** e = 0 is the page; e = 1 is the game. */
  function zoomView(e: number, rise: number, riderAlpha: number): View {
    const ox = lerp(line.left, line.right, originFrac)
    const oy = line.y + 0.5
    const S0 = zoom / ZOOM
    const scale = S0 * ZOOM ** e
    const m = scale / S0
    const sx = lerp(ox, W * fit.riderAt, e)
    const sy = lerp(oy, fit.base, e)
    if (o.page && pageBox) {
      o.page.style.transformOrigin = `${ox - pageBox.left}px ${oy - pageBox.top}px`
      o.page.style.transform = `translate(${sx - ox}px, ${sy - oy}px) scale(${m})`
    }
    o.backdrop.style.opacity = String(smooth(0.08, 0.5, e))
    return {
      ax: ride.rider.x,
      // At the page (e = 0) the course's start, y = 0, sits on the rule.
      ay: camBase * e,
      sx,
      sy,
      scale,
      rise,
      clipL: Math.max(0, sx + (line.left - ox) * m),
      clipR: Math.min(W, sx + (line.right - ox) * m),
      lineWidth: lerp(1, 1.5, e),
      riderAlpha,
    }
  }

  function view(): View {
    if (phase === 'intro') {
      const e = ease(Math.min(1, phaseT / INTRO))
      const v = zoomView(e, smooth(0.55, 1, e), smooth(0.45, 0.85, e))
      if (phaseT >= INTRO) {
        if (o.page) o.page.style.visibility = 'hidden'
        setPhase('play')
      }
      return v
    }
    if (phase === 'outro') {
      const t = Math.min(1, phaseT / OUTRO)
      const e = ease(1 - t)
      const v = zoomView(e, smooth(0.45, 1, e), smooth(0.55, 1, e))
      if (t >= 1 && finish) {
        clearPage()
        unclip()
        o.backdrop.style.opacity = '0'
        finish()
        finish = null
      }
      return v
    }
    if (phase === 'reset') {
      // The hills sink back into a plain line, the course changes, and the new one grows.
      if (phaseT < SINK) return playView(1 - smooth(0, 1, phaseT / SINK))
      if (!swapped) {
        swapped = true
        // The same course again, unless it is the daily course and the day changed.
        const today = todaysCourse(new Date())
        if (course.daily && today.seed !== seed) {
          course = today
          seed = today.seed
          ghost = readGhost(seed)
        }
        sim = createSim(createTerrain(seed), performance.now(), input)
        ride = sim.ride
        drawn = pose(sim)
        recording = startRecording(seed)
        // The new best (or the day's ghost) plays from the start.
        ghostRun = runOf(ghost)
        kept = false
        before = records()
        fx = createEffects()
        tuck = 0
        fly = 0
        flowShow = 0
        newBest = false
        newBestJump = false
        newBestFlow = false
        wasFlow = false
        zoom = fit.scale
        camBase = 0
      }
      const grow = smooth(0, 1, (phaseT - SINK) / GROW)
      if (phaseT >= SINK + GROW) setPhase('play')
      return playView(grow)
    }
    return playView(1)
  }

  // ---------- Loop ----------
  /** "Perfect", "Clean ×2": the word, with the chain once it is 2 or more. */
  const chained = (word: string) => (ride.chain > 1 ? `${word} ×${ride.chain}` : word)

  function handleEvents() {
    let flowStarted = false
    for (const ev of ride.events) {
      if (ev.type === 'flow') {
        flowStarted = true
      } else if (ev.type === 'launch') {
        sound.play({ type: 'liftoff' })
      } else if (ev.type === 'land') {
        if (ev.jump > 3) {
          sound.play(ev.thud ? { type: 'case' } : { type: 'land', jump: ev.jump })
          // Keep the camera steady in Flow, even on hard landings.
          if (!o.reducedMotion && !ride.flow)
            shake(fx, ev.thud ? 0.62 : Math.min(0.35, ev.jump / 100))
          if (ev.clean) {
            sound.play({ type: 'clean' })
            pulse(fx)
          }
          const r = ride.rider
          for (let i = 0; i < (ev.clean ? 18 : 9); i++) snow(fx, ride, r.x, r.y, r.speed, true)
        }
        // One word at a time: a new landing replaces the last one.
        if (ev.clean) say(fx, chained('Clean'))
        const metres = Math.floor(ev.jump)
        if (metres > bestJump) {
          bestJump = metres
          writeRecord('bestJump', bestJump)
          if (metres >= NOTABLE_JUMP) {
            newBestJump = true
            say(fx, `New best jump ${metres} m`)
            if (!ride.flow) {
              cheer(fx, ride)
              sound.play({ type: 'best' })
            }
          }
        }
      } else if (ev.type === 'release') {
        cue = afterRelease(cue, ev.grade)
        if (ev.grade === 'perfect') writeRecord('perfects', cue.perfects)
        // Good and missed releases say which way to move: "Good  ← earlier".
        const word = releaseWord(ev.grade, ev.off)
        if (ev.grade === 'miss' && word) say(fx, word)
        if (ev.grade === 'perfect') {
          say(fx, chained('Perfect'))
          sound.play({ type: 'perfect', chain: ride.chain })
          pulse(fx)
        } else if (ev.grade === 'good') {
          say(fx, word ?? 'Good')
          sound.play({ type: 'good' })
          pulse(fx)
        }
      }
    }
    if (flowStarted) {
      say(fx, 'Flow', true)
      if (!o.reducedMotion) celebrate(fx)
      sound.play({ type: 'flow' })
    }
    // A Flow just ended: a new longest Flow?
    if (wasFlow && ride.flow === 0) {
      const seconds = Math.round(ride.flowTime * 10) / 10
      if (seconds > bestFlow) {
        bestFlow = seconds
        writeRecord('bestFlow', bestFlow)
        newBestFlow = true
        // The record stays in the bar. Let the last note fade on its own.
      }
    }
    // Past the best run: the run is saved when the ride ends, but the moment
    // you pass the old best is the reward. Only when there is a best to pass.
    if (!newBest && before.distance > 0 && ride.distance > before.distance + 1) {
      newBest = true
      if (!ride.flow) {
        say(fx, 'New best run')
        cheer(fx, ride)
        sound.play({ type: 'best' })
      }
    }
    wasFlow = ride.flow > 0
    ride.events.length = 0
  }

  /**
   * How far into the flying pose the skier should be: none on the ground or on
   * a hop over a bump; more the higher a jump climbs; and back to the landing
   * stance as the ground comes near (by the time left to touch down).
   */
  function flyTarget(): number {
    const r = ride.rider
    if (ride.status !== 'riding' || r.grounded) return 0
    const height = r.y - ride.terrain.heightAt(r.x)
    // Opens quickly after takeoff: a part-open pose on a climb looks like leaning back.
    const high = clamp((height - 8) / 35, 0, 1)
    const toGround = r.vy < 0 ? height / -r.vy : Infinity
    const landing = clamp((toGround - 0.12) / 0.3, 0, 1)
    return high * landing
  }

  /**
   * The camera drifts down with the course, and pulls out for a high jump (see
   * camera.ts). It follows the drawn rider, not the physics steps: steps do not
   * land evenly on frames, so a camera on the steps moves in small jumps.
   */
  function updateZoom(dt: number) {
    // Drift down with the course, gently: it trends downhill run by run.
    const speed = ride.rider.grounded ? ride.rider.speed : ride.rider.vx
    const ahead = Math.min(620, speed * 0.38)
    camBase += (ride.terrain.baseAt(drawn.x + ahead) - camBase) * Math.min(1, dt * 1.65)
    const height = drawn.y - camBase
    // On the way up, the top of the jump: upward speed eases down to the
    // launch limit fast, and then gravity with the button up stops it.
    const r = ride.rider
    const up = r.grounded ? 0 : Math.min(r.vy, launchLimit(ride))
    const peak = up > 0 ? height + (up * up) / (2 * PHYSICS.airGravity) : height
    zoom = followZoom(zoom, {
      height,
      peak,
      frame: fit,
      flow: o.reducedMotion ? 0 : flowShow,
      H,
      skyTop: o.measureSkyTop?.() ?? 0,
      dt,
    })
  }

  let hudKey = ''
  function hud() {
    const h: Hud = {
      distance: Math.floor(ride.distance),
      best,
      bestJump,
      jump: Math.floor(ride.longestJump),
      status: ride.status,
      newBest,
      newBestJump,
      newBestFlow,
      flow: ride.flow > 0,
      chain: Math.min(ride.chain, FLOW.chain),
      chainNeeded: FLOW.chain,
      flowLeft: ride.flow / FLOW.time,
      flowTime: ride.flow > 0 ? ride.flowTime : 0,
      bestFlow,
      course,
      stillThere: ride.status === 'riding' && ride.idle >= IDLE_LIMIT - IDLE_WARNING,
      stopped,
    }
    const key = [
      h.distance,
      h.best,
      h.bestJump,
      h.jump,
      h.status,
      h.newBest,
      h.newBestJump,
      h.newBestFlow,
      h.flow,
      h.chain,
      h.chainNeeded,
      Math.round(h.flowLeft * 40),
      Math.floor(h.flowTime * 10),
      h.bestFlow,
      h.course.code,
      h.stillThere,
      h.stopped,
    ].join('|')
    if (key === hudKey) return
    hudKey = key
    o.onHud(h)
  }

  let last = performance.now()
  let raf = 0
  /** The last frame was in play: the physics clock is running. */
  let playing = false
  /** The ride's status at the last frame, to see a ride start. */
  let lastStatus: RideStatus = 'ready'
  function frame(now: number) {
    raf = requestAnimationFrame(frame)
    const dt = clamp((now - last) / 1000, 0, 0.05)
    last = now
    phaseT += dt

    if (phase === 'play') {
      // Physics runs on its own fixed clock (see core/sim): the same presses
      // give the same ride at any frame rate. The rider is drawn between steps.
      if (!playing) startClock(sim, now)
      playing = true
      advance(sim, now, () => {
        record(recording, ride)
        handleEvents()
      })
      hold = ride.held
      if (mouse && ride.status === 'riding' && lastStatus === 'ready') hidePointer(true)
      lastStatus = ride.status
      drawn = pose(sim)
      // Left alone too long: the rider would ski on forever. Stop the ride.
      if (ride.status === 'riding' && ride.idle >= IDLE_LIMIT) endRide('idle')
      else if (ride.status === 'riding') stopped = false
      if (ride.status === 'riding') followRider(fx, ride, drawn, hold, dt)
      updateZoom(dt)
    } else {
      // Out of play, keep what the button is, but a tap does not start a ride.
      playing = false
      lastStatus = ride.status
      hold = holdForStep(input, now, 0)
      drawn = pose(sim)
    }
    // Continuous sounds follow the ride; silent outside play (zooming, resetting).
    sound.update({
      riding: phase === 'play' && ride.status === 'riding',
      speed: ride.rider.grounded ? ride.rider.speed : Math.hypot(ride.rider.vx, ride.rider.vy),
      grounded: ride.rider.grounded,
      carving: hold,
      flowTime: ride.flow > 0 ? ride.flowTime : 0,
      vy: ride.rider.grounded ? 0 : ride.rider.vy,
      height: ride.rider.y - ride.terrain.heightAt(ride.rider.x),
    })
    stepEffects(fx, dt, !o.reducedMotion && ride.flow > 0 && phase === 'play', W, H)
    tuck += ((hold && ride.status === 'riding' ? 1 : 0) - tuck) * Math.min(1, dt * 12)
    const flyTo = flyTarget()
    fly += (flyTo - fly) * Math.min(1, dt * (flyTo > fly ? 9 : 10))
    flowShow += ((ride.flow > 0 ? 1 : 0) - flowShow) * Math.min(1, dt * (ride.flow ? 1.6 : 0.85))
    const v = view()
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx!.clearRect(0, 0, W, H)
    drawScene(ctx!, v, {
      ride,
      rider: drawn,
      cue: cueOn(cue),
      trail: fx.trail,
      pops: ride.flow ? fx.pops.filter((p) => p.big) : fx.pops,
      sparks: fx.sparks,
      rings: fx.rings,
      reducedMotion: o.reducedMotion,
      // Falling snow in Flow; none with reduced motion.
      flakes: o.reducedMotion ? [] : fx.flakes,
      // At the same moment as the drawn rider: part-way into the last step.
      ghost: ghostRun ? ghostAt(ghostRun, Math.max(0, ride.time - (1 - sim.alpha) * STEP)) : null,
      tuck,
      fly,
      flow: flowShow,
      palette,
    })
    hud()
  }

  if (o.reducedMotion) {
    o.backdrop.style.opacity = '1'
    if (o.page) o.page.style.visibility = 'hidden'
    setPhase('play')
  } else {
    if (o.page) o.page.style.willChange = 'transform'
    setPhase('intro')
  }
  raf = requestAnimationFrame(frame)

  return {
    restart,
    resetProgress,
    setSound: (on) => {
      soundOn = on
      sound.setOn(on)
    },
    close() {
      if (closing) return closing
      keepRide('close')
      sound.setOn(false)
      closing = new Promise<void>((resolve) => {
        clearPage()
        if (o.reducedMotion) {
          unclip()
          o.backdrop.style.opacity = '0'
          window.setTimeout(resolve, 160)
          return
        }
        // Measure the rule again: the window may have changed size.
        line = o.measureLine()
        pageBox = o.page?.getBoundingClientRect() ?? null
        if (o.page) o.page.style.willChange = 'transform'
        finish = resolve
        // Closed during the zoom in: zoom out from where it is.
        const from = phase === 'intro' ? (1 - Math.min(1, phaseT / INTRO)) * OUTRO : 0
        setPhase('outro')
        phaseT = from
      })
      return closing
    },
    destroy() {
      cancelAnimationFrame(raf)
      sound.dispose()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('pointermove', onMouseMove)
      hidePointer(false)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pagehide', onPageHide)
      themeWatch.disconnect()
      o.canvas.removeEventListener('pointerdown', onPointerDown)
      o.canvas.removeEventListener('pointerup', onPointerUp)
      o.canvas.removeEventListener('pointercancel', onPointerUp)
      o.canvas.removeEventListener('touchstart', onTouchStart)
      o.canvas.removeEventListener('contextmenu', onNoDefault)
      document.removeEventListener('selectstart', onNoDefault)
      clearPage()
      unclip()
    },
  }
}
