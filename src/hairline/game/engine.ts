// The Hairline game loop: input, the physics clock (core/sim), the camera, and the
// zoom between the page and the game. The zoom moves the page (a CSS
// transform) and the canvas with one mapping, so the page rule and the drawn
// ground stay on top of each other while the page fades out.
import { FLOW, IDLE_LIMIT, RIDER_SIZE, type Ride, type RideStatus } from '../core/ride'
import { advance, createSim, pose, press, startClock, type RiderPose, type Sim } from '../core/sim'
import {
  finishRecording,
  ghostAt,
  playGhost,
  keepGhost,
  parseGhosts,
  record,
  startRecording,
  type Ghost,
} from '../core/ghost'
import { courseFromCode, todaysCourse, type Course } from '../core/course'
import { createTerrain } from '../core/terrain'
import { createInput, holdForStep } from '../core/input'
import {
  LOOK,
  drawScene,
  riderCentre,
  stepPops,
  stepRings,
  stepSparks,
  stepStreaks,
  type Pop,
  type Ring,
  type Spark,
  type Streak,
  type TrailPoint,
  type View,
} from './draw'
import { readPalette } from './palette'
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
const TRAIL = 90
const STORE = {
  best: 'hairline:best',
  bestJump: 'hairline:best-jump',
  bestFlow: 'hairline:best-flow',
  ghost: 'hairline:ghost',
} as const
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

// Stats and the ghost live in this browser only. Storage can be missing or
// full; then the game plays the same, it just forgets.
function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    /* storage unavailable or full */
  }
}

/** The kept ghosts, one per course, newest first. */
function readGhosts(): Ghost[] {
  try {
    return parseGhosts(JSON.parse(read(STORE.ghost) ?? 'null'))
  } catch {
    return []
  }
}

function readGhost(seed: number): Ghost | null {
  return readGhosts().find((g) => g.seed === seed) ?? null
}

export function startEngine(o: EngineOptions): Engine {
  const ctx = o.canvas.getContext('2d')
  if (!ctx) throw new Error('Hairline needs a 2D canvas')
  let palette = readPalette()
  // The theme can change mid-game (the toggle in the bar): read the colours again.
  const themeWatch = new MutationObserver(() => {
    palette = readPalette()
  })
  themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

  let W = 0
  let H = 0
  let dpr = 1
  /** The zoom with the rider near the ground. */
  let S = 1
  let base = 0
  /** The rider's place on screen, from the left (see RIDER_AT). */
  let riderAt = RIDER_AT
  function resize() {
    W = window.innerWidth
    H = window.innerHeight
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    o.canvas.width = Math.round(W * dpr)
    o.canvas.height = Math.round(H * dpr)
    // Show about 1950 units of course on a wide screen (about two hills), fewer
    // on a phone so the square is not tiny, and never more height than fits.
    // Close in, like the reference: the hills take about half the screen
    // height when the rider is on them. Phones show less course.
    S = clamp(Math.min((H * 0.55) / 510, W / (W < 700 ? 1000 : 1400)), 0.3, 2)
    base = Math.round(H * 0.62)
    // Keep AHEAD units of course in view ahead of the rider where the screen
    // allows it. On a phone in portrait that moves the rider to RIDER_AT_MIN.
    riderAt = clamp((W - AHEAD * S) / W, RIDER_AT_MIN, RIDER_AT)
  }
  resize()
  /** The zoom now: it pulls out when the rider flies high. */
  let zoom = S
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
  let trail: TrailPoint[] = []
  let pops: Pop[] = []
  /** Clean landings in a row, and perfect releases in a row. */
  let sparks: Spark[] = []
  let rings: Ring[] = []
  let streaks: Streak[] = []
  /** The skier's pose: 0 standing, 1 tucked. Eases toward the button. */
  let tuck = 0
  /** The flying pose, 0 to 1: opens as a jump climbs, folds before the landing. */
  let fly = 0
  /** How strongly Flow shows, 0 to 1. Eases in and out. */
  let flowShow = 0
  let snowClock = 0
  let powderClock = 0
  let best = Number(read(STORE.best)) || 0
  let bestJump = Number(read(STORE.bestJump)) || 0
  let newBest = false
  let newBestJump = false
  /** The longest single Flow, in seconds, kept like the best jump. */
  let bestFlow = Number(read(STORE.bestFlow)) || 0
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
      write(STORE.best, String(best))
    }
    const flowSeconds = ride.flow > 0 ? Math.round(ride.flowTime * 10) / 10 : 0
    if (flowSeconds > bestFlow) {
      bestFlow = flowSeconds
      write(STORE.bestFlow, String(bestFlow))
    }
    if (ride.distance > (ghost?.distance ?? 0) && recording.steps > 1) {
      ghost = finishRecording(recording, ride)
      write(STORE.ghost, JSON.stringify(keepGhost(readGhosts(), ghost)))
    }
    o.track?.(
      'hairline_run',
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
    return {
      ax: drawn.x,
      ay: camBase,
      sx: W * riderAt,
      sy: base,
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
    const sx = lerp(ox, W * riderAt, e)
    const sy = lerp(oy, base, e)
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
        trail = []
        pops = []
        sparks = []
        rings = []
        streaks = []
        tuck = 0
        fly = 0
        newBest = false
        newBestJump = false
        wasFlow = false
        zoom = S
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

  /** A grain of snow thrown off the skis. `puff` throws it wider, for a landing. */
  function snow(x: number, y: number, speed: number, puff = false) {
    const r = ride.rider
    const back = r.grounded ? -Math.cos(r.angle) : -1
    sparks.push({
      x,
      y: y + 2,
      vx: back * speed * (puff ? 0.1 : 0.25) + (Math.random() - 0.5) * (puff ? 260 : 80),
      vy: 60 + Math.random() * (puff ? 260 : 160),
      age: 0,
      life: 0.35 + Math.random() * 0.35,
      snow: true,
    })
  }

  /** A soft puff of powder, kicked up behind the skis. */
  function powder(x: number, y: number, speed: number) {
    const r = ride.rider
    sparks.push({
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

  /** The reward for reaching Flow: rings bursting out and a shower of sparks. */
  function celebrate() {
    const c = riderCentre(ride.rider)
    rings.push(
      { x: c.x, y: c.y, age: 0, life: 0.8, delay: 0 },
      { x: c.x, y: c.y, age: 0, life: 0.9, delay: 0.14 }
    )
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2
      const v = 160 + Math.random() * 260
      sparks.push({
        x: c.x,
        y: c.y,
        vx: Math.cos(a) * v + ride.rider.vx * 0.2,
        vy: Math.sin(a) * v,
        age: 0,
        life: 0.5 + Math.random() * 0.5,
      })
    }
  }

  /** The pulse ring for the glow boost effect, at a good release or a clean landing. */
  function pulse() {
    if (Math.round(LOOK.boost) !== 1) return
    const c = riderCentre(ride.rider)
    rings.push({ x: c.x, y: c.y, age: 0, life: 0.45, delay: 0, reach: 45 })
  }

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
          if (ev.clean) {
            sound.play({ type: 'clean' })
            pulse()
          }
          const r = ride.rider
          for (let i = 0; i < (ev.clean ? 18 : 9); i++) snow(r.x, r.y, r.speed, true)
        }
        // One word at a time: a new landing replaces the last one.
        if (ev.clean) pops = [{ text: chained('Clean'), age: 0 }]
        const metres = Math.floor(ev.jump)
        if (metres > bestJump) {
          bestJump = metres
          write(STORE.bestJump, String(bestJump))
          if (metres >= NOTABLE_JUMP) {
            newBestJump = true
            pops = [{ text: `Best jump ${metres} m`, age: 0 }]
            sound.play({ type: 'best' })
          }
        }
      } else if (ev.type === 'release') {
        if (ev.grade === 'perfect') {
          pops = [{ text: chained('Perfect'), age: 0 }]
          sound.play({ type: 'perfect', chain: ride.chain })
          pulse()
        } else if (ev.grade === 'good') {
          pops = [{ text: 'Good', age: 0 }]
          sound.play({ type: 'good' })
          pulse()
        }
      }
    }
    if (flowStarted) {
      pops = [{ text: 'Flow', age: 0, big: true }]
      celebrate()
      sound.play({ type: 'flow' })
    }
    // A Flow just ended: a new longest Flow?
    if (wasFlow && ride.flow === 0) {
      const seconds = Math.round(ride.flowTime * 10) / 10
      if (seconds > bestFlow) {
        bestFlow = seconds
        write(STORE.bestFlow, String(bestFlow))
        pops = [{ text: `Best flow ${seconds.toFixed(1)} s`, age: 0 }]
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

  /** Pull out when the rider flies high, so the ground stays in view. */
  /**
   * The camera holds still on the hills: the course is framed around the
   * baseline, so there is nothing to chase. It pulls out only for a high jump,
   * and eases back in slowly after.
   */
  function updateZoom(dt: number) {
    // Drift down with the course, gently: it trends downhill run by run.
    camBase += (ride.terrain.baseAt(ride.rider.x) - camBase) * Math.min(1, dt * 1.2)
    // Keep the rider clear of the bar: on a phone it wraps to three lines.
    const top = Math.max(16, o.measureSkyTop?.() ?? 0)
    const room = base - Math.max(H * 0.12, top + 16)
    const height = ride.rider.y - camBase + RIDER_SIZE * 2
    const target = height * S > room ? room / height : S
    const rate = target < zoom ? 3 : 0.9
    zoom += (target - zoom) * Math.min(1, dt * rate)
    // Never let the rider leave the top of the screen, whatever the easing.
    if (height > 0) zoom = Math.min(zoom, (base - top) / height)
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
      drawn = pose(sim)
      // Left alone too long: the rider would ski on forever. Stop the ride.
      if (ride.status === 'riding' && ride.idle >= IDLE_LIMIT) endRide('idle')
      else if (ride.status === 'riding') stopped = false
      if (ride.status === 'riding') {
        const r = ride.rider
        trail.push({ x: drawn.x, y: drawn.y, air: !r.grounded, boost: ride.boost > 0 })
        if (trail.length > TRAIL) trail.shift()
        // Snow off the ski tails: more when carving with the button held.
        if (r.grounded && r.speed > 250) {
          snowClock -= dt * (hold ? 70 : 25) * Math.min(1, r.speed / 900)
          while (snowClock < 0) {
            snowClock += 1
            snow(
              r.x - Math.cos(r.angle) * RIDER_SIZE * 0.75,
              r.y - Math.sin(r.angle) * RIDER_SIZE * 0.75,
              r.speed
            )
          }
          // A powder plume behind the skis: soft puffs that rise, spread, and fade.
          powderClock -= dt * (hold ? 30 : 16) * Math.min(1, r.speed / 700)
          while (powderClock < 0) {
            powderClock += 1
            powder(
              r.x - Math.cos(r.angle) * RIDER_SIZE * 0.9,
              r.y - Math.sin(r.angle) * RIDER_SIZE * 0.9,
              r.speed
            )
          }
        }
        if (ride.flow > 0) {
          const c = riderCentre(ride.rider)
          const vx = r.grounded ? r.speed * Math.cos(r.angle) : r.vx
          const vy = r.grounded ? r.speed * Math.sin(r.angle) : r.vy
          for (let i = 0; i < 3; i++) {
            sparks.push({
              x: c.x + (Math.random() - 0.5) * RIDER_SIZE * 0.6,
              y: c.y + (Math.random() - 0.5) * RIDER_SIZE * 0.6,
              vx: vx * 0.25 + (Math.random() - 0.5) * 90,
              vy: vy * 0.25 + (Math.random() - 0.5) * 90,
              age: 0,
              life: 0.45 + Math.random() * 0.4,
            })
          }
        }
      }
      updateZoom(dt)
    } else {
      // Out of play, keep what the button is, but a tap does not start a ride.
      playing = false
      hold = holdForStep(input, now, 0)
      drawn = pose(sim)
    }
    // Continuous sounds follow the ride; silent outside play (zooming, resetting).
    sound.update({
      riding: phase === 'play' && ride.status === 'riding',
      speed: ride.rider.grounded ? ride.rider.speed : Math.hypot(ride.rider.vx, ride.rider.vy),
      grounded: ride.rider.grounded,
      carving: hold,
      flow: ride.flow > 0,
      vy: ride.rider.grounded ? 0 : ride.rider.vy,
      height: ride.rider.y - ride.terrain.heightAt(ride.rider.x),
    })
    pops = stepPops(pops, dt)
    sparks = stepSparks(sparks, dt)
    rings = stepRings(rings, dt)
    tuck += ((hold && ride.status === 'riding' ? 1 : 0) - tuck) * Math.min(1, dt * 12)
    const flyTo = flyTarget()
    fly += (flyTo - fly) * Math.min(1, dt * (flyTo > fly ? 9 : 10))
    flowShow += ((ride.flow > 0 ? 1 : 0) - flowShow) * Math.min(1, dt * 3)
    // Speed streaks rush across the screen in Flow.
    if (ride.flow > 0 && phase === 'play') {
      const count = Math.random() < dt * 28 ? 1 : 0
      for (let i = 0; i < count; i++) {
        streaks.push({
          x: W + Math.random() * 80,
          y: H * (0.12 + Math.random() * 0.8),
          len: 80 + Math.random() * 240,
          speed: 1600 + Math.random() * 1600,
        })
      }
    }
    streaks = stepStreaks(streaks, dt)

    const v = view()
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx!.clearRect(0, 0, W, H)
    drawScene(ctx!, v, {
      ride,
      rider: drawn,
      trail,
      pops,
      sparks,
      rings,
      streaks,
      ghost: ghostRun ? ghostAt(ghostRun, ride.time) : null,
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
