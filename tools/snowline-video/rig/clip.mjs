// Records a short feature clip, or still shots, of the open game on the rig's
// virtual clock (see lib.mjs). A clip is a script in clips.json: the window
// size, what the browser kept before (records, sound), and timed steps: move
// the mouse to an element, click it, press a key, or start the planned ride
// (presses.json) from a given point.
//
//   node rig/clip.mjs <name> [--url http://localhost:5733/] [--out <dir>]
//
// Output in <out> (default rig/clips/<name>/): frames/NNNNN.png, audio.wav,
// and clip.json (the timing, and where each pointer target was, in video
// pixels; `mark` steps add the boxes of other elements, for zooms). Still shots (`shots` in the script) are written as <out>/<label>.png.
import puppeteer from 'puppeteer-core'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { playGuard, shim, tick, wav } from './lib.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? process.argv[i + 1] : def
}
const name = process.argv[2]
const clips = JSON.parse(readFileSync(join(here, 'clips.json'), 'utf8'))
const clip = clips[name]
if (!clip) throw new Error(`No clip "${name}" in clips.json: ${Object.keys(clips).join(', ')}`)
const URL_ = arg('url', 'http://localhost:5733/')
const outArg = arg('out', join('clips', name))
const OUT = isAbsolute(outArg) ? outArg : join(here, outArg)
const FPS = clip.fps ?? 60
const [W, H] = clip.viewport ?? [960, 540]
const DSF = clip.scale ?? 1920 / W
/** Seconds of the game before the clip starts: the zoom in, then a beat. */
const LEAD = clip.lead ?? 1.6
const SECONDS = clip.seconds
const { presses } = JSON.parse(readFileSync(join(here, 'presses.json'), 'utf8'))

const V0 = 1e7
const SR = 48000

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: [
    '--hide-scrollbars',
    '--autoplay-policy=no-user-gesture-required',
    '--force-color-profile=srgb',
  ],
  defaultViewport: { width: W, height: H, deviceScaleFactor: DSF },
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.error('pageerror', e.message))
await page.emulateMediaFeatures([
  { name: 'prefers-color-scheme', value: clip.theme ?? 'light' },
  { name: 'prefers-reduced-motion', value: 'no-preference' },
])
const storage = { 'snowline:sound': 'on', ...(clip.storage ?? {}) }
await page.evaluateOnNewDocument(shim, V0, SR, LEAD + SECONDS + 2, storage)
await page.goto(new URL('/?play=true', URL_).href, { waitUntil: 'networkidle0' })
await page.evaluate(() => document.fonts.ready)
const cdp = await page.createCDPSession()
await cdp.send('Emulation.setDeviceMetricsOverride', {
  width: W,
  height: H,
  deviceScaleFactor: DSF,
  mobile: false,
})
// Let React mount the game before the clock starts.
await new Promise((r) => setTimeout(r, 1500))

rmSync(OUT, { recursive: true, force: true })
mkdirSync(join(OUT, 'frames'), { recursive: true })
const frameMs = 1000 / FPS
const toVideo = 1920 / W
const key = (type, code, keyName) =>
  page.evaluate(
    // From the focused element, as a real key press: listeners on the way to
    // the window (capture first) see it in the same order as in a browser.
    (type, code, keyName) =>
      (document.activeElement ?? document.body).dispatchEvent(
        new KeyboardEvent(type, { code, key: keyName, bubbles: true, cancelable: true })
      ),
    type,
    code,
    keyName
  )
const KEY_NAMES = { Space: ' ', Escape: 'Escape', KeyT: 't', KeyM: 'm', KeyR: 'r' }
async function centre(selector) {
  const el = await page.$(selector)
  if (!el) throw new Error(`No element ${selector}`)
  const b = await el.boundingBox()
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
}

// The steps, in clip seconds. The ride's presses join the queue when it starts.
const steps = (clip.steps ?? []).map((s) => ({ ...s })).sort((a, b) => a.t - b.t)
const pointer = []
const marks = []
let queue = []
const leadFrames = Math.round(LEAD * FPS)
const frames = leadFrames + Math.round(SECONDS * FPS)
let saved = 0
const guard = playGuard()
for (let i = 0; i < frames; i++) {
  const t = V0 + i * frameMs
  const clipT = (i - leadFrames) / FPS
  while (steps.length && clipT >= steps[0].t) {
    const s = steps.shift()
    if (s.ride !== undefined) {
      // The planned ride, from `s.ride` seconds into it.
      const from = s.ride * 1000
      queue = presses.filter((p) => p.t >= from).map((p) => ({ t: t + (p.t - from), down: p.down }))
    }
    // The plan stops here (before an R to end the ride, say).
    if (s.stop) queue = []
    if (s.move || s.click) {
      const at = await centre(s.move ?? s.click)
      await page.mouse.move(at.x, at.y)
      pointer.push({ t: s.t, x: at.x * toVideo, y: at.y * toVideo, click: !!s.click })
      if (s.click) await page.mouse.click(at.x, at.y)
    }
    if (s.key) {
      await key('keydown', s.key, KEY_NAMES[s.key] ?? s.key)
      await key('keyup', s.key, KEY_NAMES[s.key] ?? s.key)
    }
    for (const selector of s.mark ?? []) {
      const el = await page.$(selector)
      const b = el && (await el.boundingBox())
      if (!b) throw new Error(`No box for ${selector}`)
      marks.push({
        t: s.t,
        selector,
        x: b.x * toVideo,
        y: b.y * toVideo,
        w: b.width * toVideo,
        h: b.height * toVideo,
      })
    }
    if (s.away) {
      await page.mouse.move(W - 1, H - 1)
      pointer.push({ t: s.t, away: true })
    }
  }
  while (queue.length && queue[0].t <= t) {
    const p = queue.shift()
    guard.check((p.t - V0) / 1000 - LEAD)
    await page.evaluate((t) => window.__setNow(t), p.t)
    await key(p.down ? 'keydown' : 'keyup', 'Space', ' ')
  }
  guard.saw(await tick(page, t))
  // Still shots at their clip seconds.
  for (const shot of clip.shots ?? []) {
    if (Math.round(shot.t * FPS) !== i - leadFrames) continue
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(join(OUT, `${shot.label}.png`), Buffer.from(data, 'base64'))
  }
  if (i < leadFrames || clip.shotsOnly) continue
  const { data } = await cdp.send('Page.captureScreenshot', {
    format: 'png',
    optimizeForSpeed: true,
  })
  writeFileSync(
    join(OUT, 'frames', String(saved++).padStart(5, '0') + '.png'),
    Buffer.from(data, 'base64')
  )
  if ((i - leadFrames) % (clip.logEvery ?? 30) === 0) {
    const hud = await page.evaluate(() =>
      ['.sl-stats', '.sl-flow']
        .map((q) => document.querySelector(q))
        .map((el) => `${el?.textContent?.replace(/\s+/g, ' ').trim() ?? ''}`)
        .join(' | ')
    )
    console.log(`${clipT.toFixed(1)}s ${hud}`)
  }
}
const audio = await page.evaluate(() => window.__finishAudio())
if (audio) writeFileSync(join(OUT, 'audio.wav'), wav(Buffer.from(audio.b64, 'base64'), SR))
const info = {
  fps: FPS,
  seconds: SECONDS,
  lead: LEAD,
  // The audio track starts this many seconds before (negative) or after the clip.
  audioOffset: audio ? (audio.born - V0) / 1000 - LEAD : null,
  pointer,
  marks,
}
writeFileSync(join(OUT, 'clip.json'), JSON.stringify(info, null, 1))
console.log(info)
await browser.close()
