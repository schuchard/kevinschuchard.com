// Records the real site and the real game on a virtual clock: every frame is
// a screenshot at an exact time, and the game's own Web Audio is rendered
// offline in step with it. Output: frames/NNNNN.png and game-audio.wav, plus
// timing.json (when the audio starts and when each beat happens).
//
//   node rig/capture.mjs [--url http://localhost:5733/] [--fps 60] [--every 1]
import puppeteer from 'puppeteer-core'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { playGuard, shim, tick, wav } from './lib.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? process.argv[i + 1] : def
}
const URL_ = arg('url', 'http://localhost:5733/')
const FPS = Number(arg('fps', 60))
const EVERY = Number(arg('every', 1))
const OUT = join(here, arg('out', 'frames'))
const { presses } = JSON.parse(readFileSync(join(here, 'presses.json'), 'utf8'))

// The film's beats, in seconds of video.
const PAGE = 2.0 // the home page, before the click on the rule
const SETTLE = 1.7 // the zoom into the line, until the first press
const RIDE = presses.at(-1).t / 1000 + 1.2 // the ride, to a little after the last press
const AFTER = 3.6 // the zoom back out, and the page held under the end card
const TOTAL = PAGE + SETTLE + RIDE + AFTER

const V0 = 1e7 // virtual performance.now at video time 0: far from real time
const SR = 48000

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: [
    '--hide-scrollbars',
    '--autoplay-policy=no-user-gesture-required',
    '--force-color-profile=srgb',
  ],
  defaultViewport: { width: 1280, height: 720, deviceScaleFactor: 1.5 },
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.error('pageerror', e.message))
await page.emulateMediaFeatures([
  { name: 'prefers-color-scheme', value: 'light' },
  { name: 'prefers-reduced-motion', value: 'no-preference' },
])
await page.evaluateOnNewDocument(shim, V0, SR, TOTAL + 2)
await page.goto(URL_, { waitUntil: 'networkidle0' })
await page.evaluate(() => document.fonts.ready)
// Snow Line's trigger: hover it first, so the game's code is loaded.
const rule = await page.$('.sl-trigger')
const box = await rule.boundingBox()
const ruleX = box.x + box.width * 0.62
const ruleY = box.y + box.height / 2
await page.mouse.move(ruleX, ruleY)
await new Promise((r) => setTimeout(r, 2500))

rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })
const frameMs = 1000 / FPS
const cdp = await page.createCDPSession()
// A new session needs the scale again, or it captures at 1x.
await cdp.send('Emulation.setDeviceMetricsOverride', {
  width: 1280,
  height: 720,
  deviceScaleFactor: 1.5,
  mobile: false,
})
let saved = 0
const guard = playGuard()
async function frame(i) {
  guard.saw(await tick(page, V0 + i * frameMs))
  if (i % EVERY !== 0) return
  const { data } = await cdp.send('Page.captureScreenshot', {
    format: 'png',
    optimizeForSpeed: true,
  })
  writeFileSync(join(OUT, String(saved++).padStart(5, '0') + '.png'), Buffer.from(data, 'base64'))
}

const frames = Math.round(TOTAL * FPS)
const clickAt = Math.round(PAGE * FPS)
const rideAt = Math.round((PAGE + SETTLE) * FPS)
const rideStart = V0 + rideAt * frameMs
const escAt = Math.round((PAGE + SETTLE + RIDE) * FPS)

const queue = presses.map((p) => ({ t: rideStart + p.t, down: p.down }))
const key = (type, code, keyName) =>
  page.evaluate(
    (type, code, keyName) =>
      window.dispatchEvent(
        new KeyboardEvent(type, { code, key: keyName, bubbles: true, cancelable: true })
      ),
    type,
    code,
    keyName
  )

for (let i = 0; i < frames; i++) {
  if (i === clickAt) {
    await page.mouse.click(ruleX, ruleY)
    await page.mouse.move(1279, 719)
    await new Promise((r) => setTimeout(r, 800)) // React mounts the game
  }
  // Presses that fall before this frame, each at its exact time.
  const t = V0 + i * frameMs
  while (queue.length && queue[0].t <= t) {
    const p = queue.shift()
    guard.check((p.t - V0) / 1000)
    await page.evaluate((t) => window.__setNow(t), p.t)
    await key(p.down ? 'keydown' : 'keyup', 'Space', ' ')
  }
  if (i === escAt) await key('keydown', 'Escape', 'Escape')
  await frame(i)
  if (i % 60 === 0) {
    const hud = await page.evaluate(
      () => document.querySelector('.sl-stats')?.textContent?.replace(/\s+/g, ' ').trim() ?? ''
    )
    console.log(`${(i / FPS).toFixed(1)}s ${hud}`)
  }
}
const audio = await page.evaluate(() => window.__finishAudio())
if (audio) writeFileSync(join(here, 'game-audio.wav'), wav(Buffer.from(audio.b64, 'base64'), SR))
const timing = {
  fps: FPS / EVERY,
  total: TOTAL,
  click: PAGE,
  rideStart: PAGE + SETTLE,
  escape: PAGE + SETTLE + RIDE,
  audioOffset: audio ? (audio.born - V0) / 1000 : null,
  events: JSON.parse(readFileSync(join(here, 'presses.json'), 'utf8')).events,
}
writeFileSync(join(here, 'timing.json'), JSON.stringify(timing, null, 1))
console.log('\n', timing)
await browser.close()
