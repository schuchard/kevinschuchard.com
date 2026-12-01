// The virtual clock the rig records on, shared by capture.mjs (the film) and
// clip.mjs (the feature clips). `shim` runs in the page before its own code:
// performance.now, Date, Math.random, and requestAnimationFrame follow the
// rig's clock, and Web Audio renders offline in step with the frames. CSS
// transitions and animations and the Web Animations API follow it too: each
// one is paused when it starts and set to its place on the clock every frame.

export function shim(V0, SR, audioSeconds, storage = { 'snowline:sound': 'on' }) {
  let vnow = V0
  performance.now = () => vnow
  const DATE0 = Date.parse('2026-11-24T12:00:00-06:00')
  const RealDate = Date
  class FakeDate extends RealDate {
    constructor(...a) {
      if (a.length === 0) super(DATE0 + (vnow - V0))
      else super(...a)
    }
    static now() {
      return DATE0 + (vnow - V0)
    }
  }
  window.Date = FakeDate
  // Seeded random: the same snow, sparks, and noise every take.
  let s = 0x5eed
  Math.random = () => {
    s |= 0
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  let cbs = []
  let id = 0
  window.requestAnimationFrame = (cb) => {
    cbs.push([++id, cb])
    return id
  }
  window.cancelAnimationFrame = (i) => {
    cbs = cbs.filter((c) => c[0] !== i)
  }
  window.__setNow = (t) => {
    vnow = t
  }
  window.__now = () => vnow
  // Web Audio: one offline context, rendered in step with the frames.
  const OAC = window.OfflineAudioContext
  const realResume = OAC.prototype.resume
  window.__audio = null
  function AC() {
    if (window.__audio) return window.__audio.ctx
    const ctx = new OAC(2, Math.ceil(SR * audioSeconds), SR)
    ctx.resume = () => Promise.resolve()
    // The page may suspend or close its context; the rig owns this one.
    ctx.suspend = (t) => (t === undefined ? Promise.resolve() : OAC.prototype.suspend.call(ctx, t))
    ctx.close = () => Promise.resolve()
    window.__audio = { ctx, born: vnow, started: false, done: null }
    return ctx
  }
  Object.defineProperty(document, 'hidden', { get: () => false })
  Object.defineProperty(document, 'visibilityState', { get: () => 'visible' })
  window.AudioContext = AC
  window.webkitAudioContext = AC
  async function audioTo(t) {
    const a = window.__audio
    if (!a) return
    const at = (t - a.born) / 1000
    const quantum = 128 / SR
    const q = Math.floor(at / quantum) * quantum
    if (q <= a.ctx.currentTime + 1e-9) return
    const reached = a.ctx.suspend(q)
    if (!a.started) {
      a.started = true
      a.done = a.ctx.startRendering()
    } else {
      realResume.call(a.ctx)
    }
    await reached
  }
  // Each animation's start on the virtual clock: the frame it was first seen.
  const born = new WeakMap()
  let lastTick = V0
  function syncAnimations(t) {
    if (!document.getAnimations) return
    for (const a of document.getAnimations()) {
      if (!born.has(a)) {
        born.set(a, lastTick)
        a.pause()
      }
      a.currentTime = Math.max(0, t - born.get(a))
    }
  }
  window.__syncAnimations = () => syncAnimations(vnow)
  window.__tick = async (t) => {
    await audioTo(t)
    vnow = t
    const run = cbs
    cbs = []
    for (const [, cb] of run) cb(t)
    syncAnimations(t)
    lastTick = t
  }
  window.__finishAudio = async () => {
    const a = window.__audio
    if (!a) return null
    if (!a.started) {
      a.started = true
      a.done = a.ctx.startRendering()
    } else realResume.call(a.ctx)
    const buf = await a.done
    const n = buf.length
    const out = new Int16Array(n * 2)
    const L = buf.getChannelData(0)
    const R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L
    for (let i = 0; i < n; i++) {
      out[2 * i] = Math.max(-1, Math.min(1, L[i])) * 0x7fff
      out[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 0x7fff
    }
    const bytes = new Uint8Array(out.buffer)
    let bin = ''
    for (let i = 0; i < bytes.length; i += 0x8000)
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000))
    return { born: a.born, b64: btoa(bin) }
  }
  // What the browser kept before this visit: sound on, and any records. Only
  // once per tab, so a reload keeps what the game wrote since.
  try {
    if (!sessionStorage.getItem('rig:seeded')) {
      sessionStorage.setItem('rig:seeded', '1')
      for (const [k, v] of Object.entries(storage)) localStorage.setItem(k, v)
    }
  } catch {
    // No storage: the game opens with sound off, and the audio track is silent.
  }
}

/**
 * Runs the frame at `t` and gives the open game's phase (`intro`, `play`,
 * `reset`, `outro`), or null when the game is not open.
 */
export const tick = (page, t) =>
  page.evaluate(async (t) => {
    await window.__tick(t)
    return document.querySelector('[data-phase]')?.dataset.phase ?? null
  }, t)

/**
 * Stops the take when a planned press comes before the ride can start. The
 * zoom in runs on the frame time, and the game takes at most 50 ms from one
 * frame, so below 20 fps the zoom is longer on the rig's clock: 2.3 s at
 * 10 fps, not 1.15 s. A press in the zoom does not start a ride, so the page
 * then rides differently from the plan. The physics clock starts on the first
 * frame that begins in play, so a press must come after that frame.
 */
export function playGuard() {
  let frames = 0
  return {
    /** Call after each frame with the phase that `tick` gave. */
    saw(phase) {
      frames = phase === 'play' ? frames + 1 : 0
    },
    /** Call before each planned press. `at` is when, in seconds, for the message. */
    check(at) {
      if (frames >= 2) return
      throw new Error(
        `A planned press at ${at.toFixed(2)} s comes before the game is in play, so the page would not ride the plan. ` +
          'Start the ride later, or record at 20 fps or more (below that, the zoom in is longer).'
      )
    },
  }
}

export function wav(pcm, sr) {
  const h = Buffer.alloc(44)
  h.write('RIFF', 0)
  h.writeUInt32LE(36 + pcm.length, 4)
  h.write('WAVEfmt ', 8)
  h.writeUInt32LE(16, 16)
  h.writeUInt16LE(1, 20)
  h.writeUInt16LE(2, 22)
  h.writeUInt32LE(sr, 24)
  h.writeUInt32LE(sr * 4, 28)
  h.writeUInt16LE(4, 32)
  h.writeUInt16LE(16, 34)
  h.write('data', 36)
  h.writeUInt32LE(pcm.length, 40)
  return Buffer.concat([h, pcm])
}
