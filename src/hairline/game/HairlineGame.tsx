// The Hairline overlay: the canvas, a bar in the style of the site header, and
// a status line. Loaded only when someone opens the game. The HUD text is set
// straight on the elements by the game loop, so React does not render per frame.
import { Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { startEngine, type Engine, type Hud, type Track } from './engine'
// The game's styles load with the game, not with the page.
import './game.css'
import { formatDistance, shareMessage, type Records } from '../core/stats'

const SOUND_KEY = 'hairline:sound'

/** Sound is off unless this browser turned it on before. */
function readSoundOn(): boolean {
  try {
    return window.localStorage.getItem(SOUND_KEY) === 'on'
  } catch {
    return false
  }
}

function writeSoundOn(on: boolean) {
  try {
    window.localStorage.setItem(SOUND_KEY, on ? 'on' : 'off')
  } catch {
    /* storage unavailable */
  }
}

// The physics sliders, in the dev server on localhost only: the production
// build drops them, and a phone on the network sees the game as players do.
const TunePanel = import.meta.env.DEV
  ? lazy(() => import('./TunePanel').then((m) => ({ default: m.TunePanel })))
  : null
const onLocalhost = () =>
  typeof window !== 'undefined' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)

/** The status line: a lead, an optional note under it, and the two controls. */
type Message = { lead: string; note?: string; steps?: boolean }

function messageFor(h: Hud, touch: boolean): Message | null {
  if (h.status === 'ready') {
    const { course } = h
    if (h.stopped) return { lead: 'Ride stopped after 30 seconds with no input.', steps: true }
    if (course.changed)
      return {
        lead: 'This course has changed since it was shared.',
        note: `These are the ${course.label} hills as they are now.`,
        steps: true,
      }
    if (!course.daily)
      return { lead: `The ${course.label} course, from a shared link.`, steps: true }
    return { lead: 'A new course every day.', steps: true }
  }
  if (h.stillThere) return { lead: `Still there? ${touch ? 'Tap' : 'Press'} to keep riding.` }
  return null
}

/** Builds the status line. Text only: nothing here is read as HTML. */
function showMessage(el: HTMLElement, m: Message | null, touch: boolean) {
  const part = (tag: string, className: string, text = '') => {
    const node = document.createElement(tag)
    if (className) node.className = className
    node.textContent = text
    return node
  }
  el.replaceChildren()
  if (!m) return
  el.append(part('span', 'hl-msg-lead', m.lead))
  if (m.note) el.append(part('span', 'hl-msg-note', m.note))
  if (!m.steps) return
  // Two rows, the action on the left and when on the right.
  const steps = part('span', 'hl-msg-steps')
  // A key to hold on a keyboard; on a touch screen, the screen itself.
  const hold = part('b', '', touch ? 'Touch and hold' : 'Hold')
  if (!touch) hold.append(' ', part('kbd', '', 'Space'))
  steps.append(
    hold,
    part('span', '', 'on the way down'),
    part('b', '', 'Let go'),
    part('span', '', 'on the way up')
  )
  el.append(steps)
}

/** The address of a course, to share. */
const courseLink = (code: string) =>
  `${window.location.origin}/play-hairline?course=${encodeURIComponent(code)}`

export default function HairlineGame({
  anchor,
  page,
  originX,
  course,
  themeToggle,
  track,
  exit,
  onClosed,
}: {
  /** The zero-height element on the rule. */
  anchor: HTMLElement
  /** The element that zooms in with the rule (the page), or null for none. */
  page: HTMLElement | null
  /** The host's theme toggle, shown in the bar. None: no toggle. */
  themeToggle?: ReactNode
  /** Sends product events. None: nothing is sent. */
  track?: Track
  /** The screen x where the zoom starts. Undefined: the middle of the rule. */
  originX: number | undefined
  /** A course code from a shared link. None: today's course. */
  course: string | undefined
  /** Set when the page asks the game to close (the Back button). */
  exit: boolean
  onClosed: () => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const backdrop = useRef<HTMLDivElement>(null)
  const distance = useRef<HTMLSpanElement>(null)
  const best = useRef<HTMLSpanElement>(null)
  const bestJump = useRef<HTMLSpanElement>(null)
  const bestFlow = useRef<HTMLSpanElement>(null)
  const flow = useRef<HTMLSpanElement>(null)
  const message = useRef<HTMLParagraphElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const courseLabel = useRef<HTMLSpanElement>(null)
  /** The code of the course on screen, for Share. */
  const courseCode = useRef('')
  /** Your records so far, this ride included, for the share message. */
  const records = useRef<Records>({ distance: 0, jump: 0, flow: 0 })
  const courseName = useRef('')
  /** The result of the last share, and which control it came from. */
  const [shared, setShared] = useState<{
    result: 'copied' | 'failed'
    from: 'stats' | 'share'
  } | null>(null)
  const close = useRef<() => void>(() => {})
  const restart = useRef<() => void>(() => {})
  const engineRef = useRef<Engine | null>(null)
  const [soundOn, setSoundOn] = useState(readSoundOn)
  const soundOnRef = useRef(soundOn)
  /** Switches sound on or off. Runs in a click or a key press, so audio may start. */
  const toggleSound = useRef(() => {
    const next = !soundOnRef.current
    soundOnRef.current = next
    setSoundOn(next)
    writeSoundOn(next)
    engineRef.current?.setSound(next)
  })

  useEffect(() => {
    const el = root.current!
    const touch = window.matchMedia('(pointer: coarse)').matches
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.classList.toggle('is-reduced', reducedMotion)

    // Lock the page scroll, and keep the scrollbar's space so nothing moves.
    const html = document.documentElement
    const before = { overflow: html.style.overflow, paddingRight: html.style.paddingRight }
    const scrollbar = window.innerWidth - html.clientWidth
    html.style.overflow = 'hidden'
    if (scrollbar > 0) html.style.paddingRight = `${scrollbar}px`

    let shown = ''
    const engine = startEngine({
      canvas: canvas.current!,
      backdrop: backdrop.current!,
      page,
      measureLine: () => {
        const r = anchor.getBoundingClientRect()
        return { left: r.left, right: r.right, y: r.top }
      },
      measureSkyTop: () => bar.current?.getBoundingClientRect().bottom ?? 0,
      originX:
        originX ??
        (() => {
          const r = anchor.getBoundingClientRect()
          return r.left + r.width / 2
        })(),
      reducedMotion,
      course,
      track,
      onPhase: (phase) => {
        el.dataset.phase = phase
      },
      onExit: () => close.current(),
      onSoundKey: () => toggleSound.current(),
      onHud: (h) => {
        courseCode.current = h.course.code
        courseName.current = h.course.label
        records.current = {
          distance: Math.max(h.best, h.distance),
          jump: h.bestJump,
          flow: Math.max(h.bestFlow, h.flowTime),
        }
        courseLabel.current!.textContent = h.course.label
        distance.current!.textContent = formatDistance(h.distance)
        best.current!.textContent = h.best > 0 ? `Best run ${formatDistance(h.best)}` : ''
        // Flow progress: a square for each perfect release needed, filled as
        // you go. In Flow: the word, and a bar for the time left.
        const f = flow.current!
        if (h.flow) {
          if (f.dataset.mode !== 'flow') {
            f.dataset.mode = 'flow'
            f.innerHTML = 'Flow <span></span><b></b>'
          }
          // How long this Flow has run, live.
          f.querySelector('span')!.textContent = `${h.flowTime.toFixed(1)} s`
          f.style.setProperty('--left', String(h.flowLeft))
        } else {
          const marks = Array.from({ length: h.chainNeeded }, (_, i) =>
            i < h.chain ? '<i class="on"></i>' : '<i></i>'
          ).join('')
          f.dataset.mode = 'chain'
          f.innerHTML = marks
          f.title = `${h.chain} of ${h.chainNeeded} perfect releases to Flow`
        }
        el.toggleAttribute('data-flow', h.flow)
        bestJump.current!.textContent = h.bestJump > 0 ? `Best jump ${h.bestJump} m` : ''
        bestFlow.current!.textContent = h.bestFlow > 0 ? `Best flow ${h.bestFlow.toFixed(1)} s` : ''
        const m = messageFor(h, touch)
        const key = JSON.stringify(m)
        if (key !== shown) {
          shown = key
          showMessage(message.current!, m, touch)
        }
      },
    })

    restart.current = engine.restart
    engineRef.current = engine
    // On from an earlier visit: audio starts now, or at the first key or tap.
    if (soundOnRef.current) engine.setSound(true)
    let closing = false
    close.current = () => {
      if (closing) return
      closing = true
      void engine.close().then(onClosed)
    }
    el.focus({ preventScroll: true })

    return () => {
      engineRef.current = null
      engine.destroy()
      html.style.overflow = before.overflow
      html.style.paddingRight = before.paddingRight
    }
  }, [anchor, page, originX, course, track, onClosed])

  /** Shares your records and a link to this course: the stats and Share both do it. */
  async function share(from: 'stats' | 'share') {
    const url = courseLink(courseCode.current)
    const text = shareMessage(records.current, courseName.current)
    const touch = window.matchMedia('(pointer: coarse)').matches
    try {
      // A phone has a share sheet; elsewhere, copy the message and the link.
      if (touch && navigator.share) {
        await navigator.share({ title: 'Hairline', text, url })
        return
      }
      await navigator.clipboard.writeText(`${text} ${url}`)
      setShared({ result: 'copied', from })
    } catch (e) {
      // Closing the share sheet is not a failure.
      if (e instanceof DOMException && e.name === 'AbortError') return
      setShared({ result: 'failed', from })
    }
    window.setTimeout(() => setShared(null), 1600)
  }

  // Close when the page asks (the Back button took `play` off the address).
  // Only after the address has had `play`: a click opens the game a moment
  // before the router adds it.
  const hadPlay = useRef(false)
  useEffect(() => {
    if (!exit) hadPlay.current = true
    else if (hadPlay.current) close.current()
  }, [exit])

  return createPortal(
    <div
      ref={root}
      className="hl"
      role="dialog"
      aria-modal="true"
      aria-label="Hairline, a small game"
      tabIndex={-1}
      data-phase="intro"
    >
      <div ref={backdrop} className="hl-backdrop" />
      <canvas ref={canvas} className="hl-canvas" aria-hidden="true" />
      <div ref={bar} className="hl-bar">
        <p className="hl-title">
          <span aria-hidden="true" />
          Hairline
          <span ref={courseLabel} className="hl-course" />
        </p>
        {/* A click copies your stats and a link to this course. */}
        <button
          type="button"
          className="hl-stats"
          title="Copy your stats and a link to this course"
          aria-label="Copy your stats and a link to this course"
          data-shared={shared?.from === 'stats' ? shared.result : undefined}
          onClick={(e) => {
            void share('stats')
            // Hand the keys back to the game.
            e.currentTarget.blur()
          }}
        >
          <span ref={distance} className="hl-distance">
            0 m
          </span>
          <span ref={best} />
          <span ref={bestJump} />
          <span ref={bestFlow} />
          {/* Last: its width changes as Flow builds and runs. */}
          <span ref={flow} className="hl-flow" aria-hidden="true" />
        </button>
        {/* The host's theme toggle. After a click, hand the keys back to
            the game: Space must not press it again. */}
        <span
          className="hl-theme"
          onPointerUp={(e) => {
            if (e.target instanceof HTMLElement) e.target.blur()
          }}
        >
          {themeToggle}
        </span>
        <button
          type="button"
          className="hl-share"
          title="Copy your stats and a link to this course"
          onClick={(e) => {
            void share('share')
            // Hand the keys back to the game.
            e.currentTarget.blur()
          }}
        >
          {shared?.from !== 'share'
            ? 'Share'
            : shared.result === 'copied'
              ? 'Copied'
              : 'Copy failed'}
        </button>
        <button
          type="button"
          className="hl-sound"
          aria-pressed={soundOn}
          onClick={(e) => {
            toggleSound.current()
            // Hand the keys back to the game.
            e.currentTarget.blur()
          }}
        >
          Sound {soundOn ? 'on' : 'off'} <kbd>M</kbd>
        </button>
        <button
          type="button"
          className="hl-restart"
          onClick={(e) => {
            restart.current()
            // Hand the keys back to the game.
            e.currentTarget.blur()
          }}
        >
          Start over <kbd>R</kbd>
        </button>
        <button type="button" className="hl-close" onClick={() => close.current()}>
          Close <kbd>Esc</kbd>
        </button>
      </div>
      <p ref={message} className="hl-msg" aria-live="polite" />
      {TunePanel && onLocalhost() && (
        <Suspense fallback={null}>
          <TunePanel />
        </Suspense>
      )}
    </div>,
    document.body
  )
}
