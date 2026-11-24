// The way into Snow Line, the game hidden in the rule above the Timeline. The
// rule is the button: hover it and it turns blue from the pointer outward.
// The game code loads only on hover, focus, or click.
//
// The open game has its own address, /play-snowline, so analytics count it as a page
// with its own time on page. Opening it is not a navigation: the router sets
// `play` on the home page and masks the URL as /play-snowline. Back closes the game.
// A shared course adds `course` ("6-2026-11-23"): /play-snowline?course=… .
//
// This is the embed: the one place that knows the site (its router, page
// wrapper, theme toggle, and analytics) and hands them to the game.
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { getRouteApi, useNavigate, useRouter } from '@tanstack/react-router'
import { ThemeToggle } from '@/components/ThemeToggle'
import { connectAnalytics, track } from './analytics'
import { setGameAsHomeScreenApp } from './home-screen'

const load = () => import('../game/SnowLineGame')
const loadPreview = () => import('../game/preview')
/** Other ways in, elsewhere on the page: hover shows the hint, a click opens the game. */
const MORE_TRIGGERS = '[data-snowline-trigger]'
const SnowLineGame = lazy(load)
const home = getRouteApi('/')

export function SnowLine() {
  const search = home.useSearch()
  const navigate = useNavigate()
  const router = useRouter()
  const [anchor, setAnchor] = useState<HTMLDivElement | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const skier = useRef<HTMLCanvasElement>(null)
  /** Focus is coming back from the closed game: do not show the hint for it. */
  const returning = useRef(false)
  /** Opened from the rule: where on it the zoom starts. */
  const [opened, setOpened] = useState<{ originX: number } | null>(null)
  /** Closed, and waiting for the address to drop `play`. */
  const [dismissed, setDismissed] = useState(false)
  /** We added the /play-snowline history entry, so closing can go back to the page before it. */
  const pushed = useRef(false)

  // Open from a click, or on arrival at /play-snowline (a link or a reload): then the
  // zoom starts from the middle of the rule.
  // Once the address has dropped `play`, the game can open from it again (a
  // later link to /play-snowline in the same visit).
  const [playBefore, setPlayBefore] = useState(search.play)
  if (playBefore !== search.play) {
    setPlayBefore(search.play)
    if (!search.play) setDismissed(false)
  }
  const game = opened ?? (search.play && !dismissed ? { originX: undefined } : null)

  // The game is open: pick up the site's analytics for its events.
  const isOpen = game !== null
  useEffect(() => {
    if (isOpen) connectAnalytics()
  }, [isOpen])

  // The game is open: Add to Home Screen saves the game, not the home page.
  useEffect(() => (isOpen ? setGameAsHomeScreenApp() : undefined), [isOpen])

  // Arrived at /play-snowline (a link or a reload goes through /?play=true): show
  // /play-snowline in the address bar, so analytics count the visit as the game.
  useEffect(() => {
    if (search.play && window.location.pathname !== '/play-snowline') {
      void navigate({
        to: '/',
        search: (prev) => prev,
        // A shared course stays in the address, so it can be shared again.
        mask: { to: '/play-snowline', search: { course: search.course } },
        replace: true,
        resetScroll: false,
        // The real location does not change, and the router skips a
        // navigation to the same place. New history state makes it apply.
        state: (prev) => ({ ...prev, snowLine: true }),
      })
    }
  }, [search.play, search.course, navigate])

  // ---------- The hint ----------
  // Hovering the rule (and the band above it) or the photo turns the rule
  // blue from the pointer, shows "Play Snow Line", and stands the skier on the
  // rule under the pointer. A class on the anchor, not React state: it
  // changes with every pointer move.
  const showHint = useCallback(
    (clientX: number) => {
      if (!anchor) return
      const r = anchor.getBoundingClientRect()
      const x = Math.min(r.width - 24, Math.max(24, clientX - r.left))
      anchor.style.setProperty('--sl-x', `${x}px`)
      if (anchor.classList.contains('is-hot')) return
      // The skier trails the pointer only while the hint shows. Its first
      // place is set before that starts, so it does not glide in from the
      // last hover: read its style once, then switch the hint on.
      if (skier.current) void getComputedStyle(skier.current).left
      anchor.classList.add('is-hot')
      void load()
      // The skier is drawn in the page's colours each time, so it follows the theme.
      void loadPreview().then((m) => {
        if (skier.current) m.drawPreview(skier.current)
      })
    },
    [anchor]
  )
  const hideHint = useCallback(() => {
    if (!anchor) return
    // Fade out where it stands: stop the glide at its current place.
    if (skier.current) anchor.style.setProperty('--sl-x', getComputedStyle(skier.current).left)
    anchor.classList.remove('is-hot')
  }, [anchor])

  function openGame(originX: number) {
    hideHint()
    setDismissed(false)
    setOpened({ originX })
    if (search.play) return
    pushed.current = true
    void navigate({
      to: '/',
      // The rule always opens today's course.
      search: ({ course: _course, ...prev }) => ({ ...prev, play: true }),
      mask: { to: '/play-snowline' },
      resetScroll: false,
    })
  }

  const onClosed = useCallback(() => {
    setOpened(null)
    setDismissed(true)
    // Focus goes back to the rule, quietly: no hint until the next Tab to it.
    returning.current = true
    trigger.current?.focus({ preventScroll: true })
    if (!router.state.location.search.play) return
    if (pushed.current) {
      pushed.current = false
      router.history.back()
    } else {
      void navigate({
        to: '/',
        search: ({ play: _play, course: _course, ...rest }) => rest,
        replace: true,
        resetScroll: false,
      })
    }
  }, [navigate, router])

  // The other ways in (the photo): the same hint, and a click opens the game.
  // Mouse only for the hint; a tap opens the game straight away.
  const open = useRef(openGame)
  const gameOpen = useRef(false)
  useEffect(() => {
    open.current = openGame
    gameOpen.current = game !== null
  })
  useEffect(() => {
    if (!anchor) return
    const els = Array.from(document.querySelectorAll<HTMLElement>(MORE_TRIGGERS))
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && !gameOpen.current) showHint(e.clientX)
    }
    const click = (e: MouseEvent) => {
      if (!gameOpen.current) open.current(e.clientX)
    }
    for (const el of els) {
      el.addEventListener('pointerenter', move)
      el.addEventListener('pointermove', move)
      el.addEventListener('pointerleave', hideHint)
      el.addEventListener('click', click)
    }
    return () => {
      for (const el of els) {
        el.removeEventListener('pointerenter', move)
        el.removeEventListener('pointermove', move)
        el.removeEventListener('pointerleave', hideHint)
        el.removeEventListener('click', click)
      }
    }
  }, [anchor, showHint, hideHint])

  return (
    <div ref={setAnchor} className="sl-anchor">
      <button
        ref={trigger}
        type="button"
        className="sl-trigger"
        aria-label="Play Snow Line, a small game"
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') showHint(e.clientX)
        }}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse') showHint(e.clientX)
        }}
        onPointerLeave={hideHint}
        // Tabbing to the rule shows the hint at its middle, like a hover.
        onFocus={(e) => {
          if (returning.current) {
            returning.current = false
            return
          }
          const r = e.currentTarget.getBoundingClientRect()
          showHint(r.left + r.width / 2)
        }}
        onBlur={hideHint}
        onClick={(e) => {
          if (game) return
          const r = e.currentTarget.getBoundingClientRect()
          // A keyboard click has no pointer position: start from the middle.
          openGame(e.detail > 0 ? e.clientX : r.left + r.width / 2)
        }}
      >
        <span className="sl-hint" aria-hidden="true">
          Play Snow Line
        </span>
      </button>
      <canvas ref={skier} className="sl-skier" aria-hidden="true" />
      {game && anchor && (
        <Suspense fallback={null}>
          <SnowLineGame
            anchor={anchor}
            // The site's page wrapper zooms in with the rule.
            page={anchor.closest<HTMLElement>('.sg')}
            themeToggle={<ThemeToggle />}
            track={track}
            originX={game.originX}
            // Opened from the rule: today's course. From a link: the shared one.
            course={opened ? undefined : search.course}
            // The address lost `play` (the Back button): zoom out and close.
            exit={!search.play}
            onClosed={onClosed}
          />
        </Suspense>
      )}
    </div>
  )
}
