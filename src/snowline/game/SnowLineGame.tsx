// The Snow Line overlay: the canvas, a bar in the style of the site header, and
// a status line. Loaded only when someone opens the game. The HUD text is set
// straight on the elements by the game loop, so React does not render per frame.
import { Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { startEngine, type Engine, type Hud, type Track } from './engine'
// The game's styles load with the game, not with the page.
import './game.css'
import { formatDistance, shareMessage, type Records } from '../core/stats'

const SOUND_KEY = 'snowline:sound'

/** Sound is off unless this browser turned it on before. */
function readSoundOn(): boolean {
  try {
    const store = window.localStorage
    // 'hairline:sound' is the key from before the rename.
    return (store.getItem(SOUND_KEY) ?? store.getItem('hairline:sound')) === 'on'
  } catch {
    return false
  }
}

/** Forgets the sound setting, the old `hairline:` key too: off, as on a first visit. */
function clearSoundOn() {
  try {
    window.localStorage.removeItem(SOUND_KEY)
    window.localStorage.removeItem('hairline:sound')
  } catch {
    /* storage unavailable */
  }
}

function writeSoundOn(on: boolean) {
  try {
    window.localStorage.setItem(SOUND_KEY, on ? 'on' : 'off')
  } catch {
    /* storage unavailable */
  }
}

/**
 * The physics sliders show only on this computer (localhost), and only when
 * this browser asks for them.
 */
function tuneOn(): boolean {
  if (!['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) return false
  try {
    return window.localStorage.getItem('snowline:tune') === 'on'
  } catch {
    return false
  }
}

// The physics sliders, in the dev server on localhost only. The production
// build drops them and their styles (`import.meta.env.DEV` is false there).
// Hidden by default. To show them, run
// `localStorage.setItem('snowline:tune', 'on')` and reload the page.
const TunePanel =
  import.meta.env.DEV && tuneOn()
    ? lazy(() => import('./TunePanel').then((m) => ({ default: m.TunePanel })))
    : null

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
  el.append(part('span', 'sl-msg-lead', m.lead))
  if (m.note) el.append(part('span', 'sl-msg-note', m.note))
  if (!m.steps) return
  // Two rows, the action on the left and when on the right.
  const steps = part('span', 'sl-msg-steps')
  // A key to hold on a keyboard; on a touch screen, the screen itself.
  const hold = part('b', '', touch ? 'Touch and hold' : 'Hold')
  if (!touch) hold.append(' ', part('kbd', '', 'Space'))
  steps.append(
    hold,
    part('span', '', 'on the way down'),
    part('b', '', 'Let go'),
    part('span', '', 'at the bottom')
  )
  el.append(steps)
}

/** A menu icon: line paths on a 24 grid, in the text colour. */
function Icon({ d }: { d: string[] }) {
  return (
    <svg className="sl-icon" viewBox="0 0 24 24" aria-hidden="true">
      {d.map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  )
}
const ICONS = {
  share: ['M12 3.5v11', 'M8 7.5l4-4 4 4', 'M5.5 12v6.5a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V12'],
  soundOn: ['M4 9.5h3l5-4v13l-5-4H4z', 'M15.5 9.5a3.5 3.5 0 0 1 0 5', 'M18 7a7 7 0 0 1 0 10'],
  soundOff: ['M4 9.5h3l5-4v13l-5-4H4z', 'M15.5 9.5l5 5', 'M20.5 9.5l-5 5'],
  restart: ['M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9', 'M4.5 4.5V9H9'],
  reset: ['M4.5 7h15', 'M9.5 7V4.5h5V7', 'M6.5 7l1 12.5h9l1-12.5', 'M10.5 11v5', 'M13.5 11v5'],
  help: [
    'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z',
    'M9.6 9.6a2.5 2.5 0 0 1 4.8.8c0 1.6-2.4 2.1-2.4 3.6',
    'M12 16.9v.1',
  ],
}

/** The address of a course, to share. */
const courseLink = (code: string) =>
  `${window.location.origin}/play-snowline?course=${encodeURIComponent(code)}`

export default function SnowLineGame({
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
  const distance = useRef<HTMLElement>(null)
  const best = useRef<HTMLElement>(null)
  const bestJump = useRef<HTMLElement>(null)
  const bestFlow = useRef<HTMLElement>(null)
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
  /** The settings menu (theme, share, sound, start over) is open. */
  const [menuOpen, setMenuOpen] = useState(false)
  /** The controls, listed in the menu under Help. */
  const [help, setHelp] = useState(false)
  /** Reset progress was pressed once: a second press within a few seconds resets. */
  const [confirmReset, setConfirmReset] = useState(false)
  /** Holds the host's theme toggle: T presses it. */
  const theme = useRef<HTMLSpanElement>(null)
  const confirmTimer = useRef(0)
  /** A touch screen: Help lists the touch controls, not the keys. */
  const [touchHelp] = useState(() => window.matchMedia('(pointer: coarse)').matches)
  const menu = useRef<HTMLDivElement>(null)
  const gear = useRef<HTMLButtonElement>(null)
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
    /** The chain the Flow squares show; -1 for none yet. */
    let chainShown = -1
    /** The new bests the stats show, to pop each one once. */
    let shownNew = { run: false, jump: 0, flow: 0 }
    /** A stat value grows and glows, then settles. */
    const pop = (value: HTMLElement) => {
      if (reducedMotion) return
      value.animate(
        [
          { transform: 'scale(1.45)', textShadow: '0 0 0.6em currentColor' },
          { transform: 'scale(1)', textShadow: '0 0 0 transparent' },
        ],
        { duration: 700, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.3)' }
      )
    }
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
        best.current!.textContent = h.best > 0 ? formatDistance(h.best) : ''
        // Riding or not: the bests dim while you ride (game.css).
        el.dataset.status = h.status
        // Flow progress: a square for each perfect release needed, filled as
        // you go. In Flow: the word, and a bar for the time left. Built again
        // only when it changes, so a square that fills can pop once.
        const f = flow.current!
        if (h.flow) {
          if (f.dataset.mode !== 'flow') {
            f.dataset.mode = 'flow'
            f.innerHTML = 'Flow <span></span><b></b>'
          }
          // How long this Flow has run, live.
          f.querySelector('span')!.textContent = `${h.flowTime.toFixed(1)} s`
          f.style.setProperty('--left', String(h.flowLeft))
          chainShown = -1
        } else if (h.chain !== chainShown || f.dataset.mode !== 'chain') {
          // A chain that drops mid-ride is a miss: the squares it had flash out.
          const lost =
            f.dataset.mode === 'chain' && h.status === 'riding' && h.chain < chainShown
              ? chainShown
              : 0
          const grew = f.dataset.mode === 'chain' && h.chain > chainShown
          const marks = Array.from({ length: h.chainNeeded }, (_, i) => {
            if (i < h.chain)
              return grew && i === h.chain - 1 ? '<i class="on is-new"></i>' : '<i class="on"></i>'
            return i < lost ? '<i class="is-lost"></i>' : '<i></i>'
          }).join('')
          f.dataset.mode = 'chain'
          f.innerHTML = marks
          f.title = `${h.chain} of ${h.chainNeeded} perfect releases to Flow`
          chainShown = h.chain
        }
        el.toggleAttribute('data-flow', h.flow)
        bestJump.current!.textContent = h.bestJump > 0 ? `${h.bestJump} m` : ''
        bestFlow.current!.textContent = h.bestFlow > 0 ? `${h.bestFlow.toFixed(1)} s` : ''
        // A new best this ride: the stat turns the accent colour and stays
        // so until the ride ends, and pops each time it is set. Passing the
        // best run marks this run and the best it passed.
        const mark = (value: HTMLElement, on: boolean, popNow: boolean) => {
          value.parentElement!.toggleAttribute('data-new', on)
          if (popNow) pop(value)
        }
        mark(distance.current!, h.newBest, h.newBest && !shownNew.run)
        mark(best.current!, h.newBest, false)
        mark(bestJump.current!, h.newBestJump, h.newBestJump && h.bestJump !== shownNew.jump)
        mark(bestFlow.current!, h.newBestFlow, h.newBestFlow && h.bestFlow !== shownNew.flow)
        shownNew = {
          run: h.newBest,
          jump: h.newBestJump ? h.bestJump : 0,
          flow: h.newBestFlow ? h.bestFlow : 0,
        }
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

  // T switches light and dark by pressing the host's theme toggle, so the
  // game does not need to know how the host keeps its theme.
  useEffect(() => {
    if (!themeToggle) return
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'KeyT' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.target instanceof HTMLInputElement) return
      theme.current?.querySelector('button')?.click()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [themeToggle])

  // While the menu is open, Escape closes the menu and not the game, and a
  // press outside it closes it. The press still reaches the game.
  useEffect(() => {
    if (!menuOpen) return
    const el = root.current!
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopImmediatePropagation()
      setMenuOpen(false)
    }
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (menu.current?.contains(t) || gear.current?.contains(t)) return
      setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey, true)
    el.addEventListener('pointerdown', onDown, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      el.removeEventListener('pointerdown', onDown, true)
    }
  }, [menuOpen])

  /** Shares your records and a link to this course: the stats and Share both do it. */
  async function share(from: 'stats' | 'share') {
    const url = courseLink(courseCode.current)
    const text = shareMessage(records.current, courseName.current)
    const touch = window.matchMedia('(pointer: coarse)').matches
    try {
      // A phone has a share sheet; elsewhere, copy the message and the link.
      if (touch && navigator.share) {
        await navigator.share({ title: 'Snow Line', text, url })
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
      aria-label="Snow Line, a small game"
      tabIndex={-1}
      data-phase="intro"
      data-menu={menuOpen ? '' : undefined}
    >
      <div ref={backdrop} className="sl-backdrop" />
      <canvas ref={canvas} className="sl-canvas" aria-hidden="true" />
      <div ref={bar} className="sl-bar">
        <p className="sl-title">
          <span aria-hidden="true" />
          Snow Line
          <span ref={courseLabel} className="sl-course" />
        </p>
        {/* The Flow progress, after the course's date. */}
        <span ref={flow} className="sl-flow" aria-hidden="true" />
        {/* A click copies your stats and a link to this course. */}
        <button
          type="button"
          className="sl-stats"
          title="Copy your stats and a link to this course"
          aria-label="Copy your stats and a link to this course"
          data-shared={shared?.from === 'stats' ? shared.result : undefined}
          onClick={(e) => {
            void share('stats')
            // Hand the keys back to the game.
            e.currentTarget.blur()
          }}
        >
          {/* Each stat: a label and a value. The label is beside the value on
              a wide screen and above it on a narrow one. A stat with no value
              yet is hidden. */}
          <span className="sl-stat sl-distance">
            <small>This run</small> <b ref={distance}>0 m</b>
          </span>
          <span className="sl-stat">
            <small>Best run</small> <b ref={best} />
          </span>
          <span className="sl-stat">
            <small>Best jump</small> <b ref={bestJump} />
          </span>
          <span className="sl-stat">
            <small>Best flow</small> <b ref={bestFlow} />
          </span>
        </button>
        <button
          ref={gear}
          type="button"
          className="sl-gear"
          aria-label="Settings"
          title="Settings"
          aria-expanded={menuOpen}
          aria-controls="sl-menu"
          onClick={(e) => {
            // The menu opens on its list, with Help closed.
            setHelp(false)
            setConfirmReset(false)
            setMenuOpen((open) => !open)
            // A click hands the keys back to the game; a key press keeps focus.
            if (e.detail > 0) e.currentTarget.blur()
          }}
        >
          {/* A snowflake: one arm with a V near its tip, six times round. */}
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {[0, 60, 120, 180, 240, 300].map((turn) => (
              <path
                key={turn}
                d="M12 12V2.5M9.4 4.4 12 7l2.6-2.6"
                transform={`rotate(${turn} 12 12)`}
              />
            ))}
          </svg>
        </button>
        {/* The word, and on a wide screen with a keyboard, the key beside it. */}
        <button
          type="button"
          className="sl-close"
          aria-label="Close"
          title="Close"
          onClick={() => close.current()}
        >
          Close
          <kbd>Esc</kbd>
        </button>
        {/* The settings, hidden until the gear opens them. */}
        <div
          ref={menu}
          id="sl-menu"
          className="sl-menu"
          data-open={menuOpen ? '' : undefined}
          inert={!menuOpen}
        >
          {/* The ride: start over, share it. */}
          <button
            type="button"
            className="sl-restart"
            onClick={(e) => {
              restart.current()
              setMenuOpen(false)
              // Hand the keys back to the game.
              e.currentTarget.blur()
            }}
          >
            <Icon d={ICONS.restart} />
            Start over <kbd>R</kbd>
          </button>
          <button
            type="button"
            className="sl-share"
            title="Copy your stats and a link to this course"
            onClick={(e) => {
              void share('share')
              // Hand the keys back to the game.
              e.currentTarget.blur()
            }}
          >
            <Icon d={ICONS.share} />
            {shared?.from !== 'share'
              ? 'Share'
              : shared.result === 'copied'
                ? 'Copied'
                : 'Copy failed'}
          </button>
          {/* How it sounds and looks. */}
          <button
            type="button"
            className="sl-sound sl-sep"
            aria-pressed={soundOn}
            onClick={(e) => {
              toggleSound.current()
              // Hand the keys back to the game.
              e.currentTarget.blur()
            }}
          >
            <Icon d={soundOn ? ICONS.soundOn : ICONS.soundOff} />
            Sound {soundOn ? 'on' : 'off'} <kbd>M</kbd>
          </button>
          {/* The host's theme toggle. After a click, hand the keys back to
              the game: Space must not press it again. */}
          <span
            ref={theme}
            className="sl-theme"
            onPointerUp={(e) => {
              if (e.target instanceof HTMLElement) e.target.blur()
            }}
          >
            {themeToggle}
          </span>
          <button
            type="button"
            className="sl-help-toggle sl-sep"
            aria-expanded={help}
            aria-controls="sl-help"
            onClick={(e) => {
              setHelp((open) => !open)
              if (e.detail > 0) e.currentTarget.blur()
            }}
          >
            <Icon d={ICONS.help} />
            Help
          </button>
          {help && (
            <dl id="sl-help" className="sl-help">
              {touchHelp ? (
                <>
                  <dt>Touch and hold</dt>
                  <dd>on the way down</dd>
                  <dt>Let go</dt>
                  <dd>at the bottom</dd>
                </>
              ) : (
                <>
                  <dt>
                    <kbd>Space</kbd>
                  </dt>
                  <dd>Hold on the way down, let go at the bottom</dd>
                  <dt>
                    <kbd>↑</kbd> <kbd>↓</kbd> <kbd>W</kbd> <kbd>S</kbd>
                  </dt>
                  <dd>The same as Space</dd>
                  <dt>
                    <kbd>R</kbd>
                  </dt>
                  <dd>Start over</dd>
                  <dt>
                    <kbd>M</kbd>
                  </dt>
                  <dd>Sound on or off</dd>
                  {themeToggle && (
                    <>
                      <dt>
                        <kbd>T</kbd>
                      </dt>
                      <dd>Light or dark</dd>
                    </>
                  )}
                  <dt>
                    <kbd>Esc</kbd>
                  </dt>
                  <dd>Close the menu, then the game</dd>
                </>
              )}
            </dl>
          )}
          {/* Forgets the bests, the ghosts, and the sound setting. A second
              press confirms: there is no undo. */}
          <button
            type="button"
            className="sl-reset sl-sep"
            data-confirm={confirmReset ? '' : undefined}
            onClick={(e) => {
              window.clearTimeout(confirmTimer.current)
              if (!confirmReset) {
                setConfirmReset(true)
                confirmTimer.current = window.setTimeout(() => setConfirmReset(false), 4000)
                return
              }
              setConfirmReset(false)
              engineRef.current?.resetProgress()
              clearSoundOn()
              soundOnRef.current = false
              setSoundOn(false)
              engineRef.current?.setSound(false)
              setMenuOpen(false)
              // Hand the keys back to the game.
              e.currentTarget.blur()
            }}
          >
            <Icon d={ICONS.reset} />
            {confirmReset ? 'Reset all? Press again' : 'Reset progress'}
          </button>
        </div>
      </div>
      <p ref={message} className="sl-msg" aria-live="polite" />
      {TunePanel && (
        <Suspense fallback={null}>
          <TunePanel />
        </Suspense>
      )}
    </div>,
    document.body
  )
}
