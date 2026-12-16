# Snow Line

The small game in the rule above the Timeline. It was called Hairline until course version 8: `/play-hairline` redirects here, and saved bests under `hairline:` keys still load. It is its own domain, so it can move into its own app later. Everything it needs is in this folder.

## Layers

| Folder   | What it is                                                                                                                                                                                                                                                                                                                                                                                                                                                           | It can import                                             |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `core/`  | The rules: physics (`ride.ts`), hills (`terrain.ts`), courses and their codes (`course.ts`, `course-code.ts`), ghosts, kept as presses and replayed (`ghost.ts`), the button as a timeline (`input.ts`), the valley cue rule and release words (`cue.ts`), the fixed physics clock (`sim.ts`), stats for analytics (`stats.ts`), the sound map (`sound-map.ts`). Pure and tested.                                                                                    | Only other `core/` modules.                               |
| `game/`  | The browser game: the loop (`engine.ts`), the camera framing (`camera.ts`, tested), effects (`effects.ts`), what the browser keeps (`storage.ts`), drawing (`draw.ts`, `skier.ts`), sound (`sound.ts`), the overlay (`SnowLineGame.tsx`, `game.css`), and the dev tuning panel (`TunePanel.tsx`, dev server on localhost only, hidden unless `localStorage` has `snowline:tune` set to `on`, then behind a gear; it and `tune.css` are not in the production build). | `core/`, React, and its own files. Nothing from the site. |
| `embed/` | The link to this site: the trigger on the rule (`SnowLine.tsx`, `trigger.css`), the address (`search.ts`), the home screen manifest and icon (`home-screen.ts`), and the PostHog adapter (`analytics.ts`).                                                                                                                                                                                                                                                           | Anything. It is the only layer that knows the site.       |

`index.ts` is the public entry. The site imports only from `@/snowline`. ESLint enforces these rules (`eslint.config.js`).

## Home screen

iOS Add to Home Screen saves the manifest's `start_url` and `name`, not the address in the bar or the page title, and takes its icon from `apple-touch-icon`. Safari reads a page's manifest once and keeps it until the page loads again, so the site has no manifest link of its own. While the game is open, the embed (`embed/home-screen.ts`) adds a link to Snow Line's manifest in `public/static/snowline/`, points the touch icon there, and sets the home screen name, so the saved icon opens the game as "Snow Line". Closing the game takes them away; a manifest Safari already read stays until the next page load. A saved icon keeps what it copied when it was saved: a new icon reaches a phone only when the icon is added again. It is not a full PWA: no service worker, no offline play.

The icon is the ground line and the skier in flight, white on the site's accent blue. `icon.svg` and `icon-maskable.svg` (the art scaled into the safe circle) are the sources; the PNGs are rendered from them with resvg at 180, 192, 512, and 512 maskable. The skier is drawn by `game/skier.ts`, so a big change to the figure is a reason to redraw the icon.

## Lazy loading

- The home page loads only the embed: the trigger and its CSS (imported by `src/styles/app.css`). The trigger is the rule and the empty band above it. Any element with `data-snowline-trigger` (the hero photo) is a second way in: hover shows the same hint, a click opens the game.
- Hover loads `game/preview.ts` (the skier for the hint) and starts loading the game.
- `game/` loads on hover, focus, or click of the rule (`import('../game/SnowLineGame')`). `game.css` loads with it.
- The site's build checks this (`src/lib/snowline-budget/`): it fails if a `game/` module is in a chunk the home page loads first, or if the Snow Line code in those chunks passes 8 KB. Import `game/` from `embed/` only with `import()`.

## Drawing

Canvas 2D, in `game/draw.ts`. The ground is one line: the rule on the page. Keep it that way; the line is the idea of the game. Effects show what the ride does (a boost, a landing, Flow), not scenery. `game/skier.ts` is the skier figure as lines and shapes, apart from how it is drawn. Drawing changes do not change `COURSE_VERSION`.

## Flow and the mountain

Course version 11 adds pairs of wide bowls (`glide`) and a long drop after a short lip (`flight`). Each flight follows a glide. The player controls the length of the jump with the same press and release as on the smaller hills.

In Flow, the camera pulls back, the ghost fades and fine lines follow the skis. Reduced motion skips the extra camera movement, wake and snowfall. With sound on (M), the ride sets the pitch of a slow melody. Dives take the low notes and high jumps take the upper octave.

## What the game gets from its host

`SnowLineGame` takes these props, so it does not reach into the page:

- `anchor`: the element on the rule where the zoom starts.
- `page`: the element that zooms with the rule, or `null`.
- `themeToggle`: an element for the bar, or nothing.
- `track(event, props, leaving)`: sends product events, or nothing.
- `course`: a course code from a link, or nothing for today's course.
- `exit` and `onClosed`: the host asks the game to close, and the game reports when it has closed.

The CSS uses the host's tokens: `--fg`, `--fg-muted`, `--bg`, `--accent`, `--border`, `--font-sans`. The game reads the `dark` class on `<html>` to update its colours.

## Moving it into its own app

1. Copy `core/` and `game/`.
2. Write a new host in place of `embed/`: a full-screen page that renders `SnowLineGame` with `page={null}`, and defines the CSS tokens.
3. Keep `COURSE_VERSION` and the course code format, so links and ghosts carry over.

## Versioning

A change to how the game plays raises `COURSE_VERSION` in `core/terrain.ts` by 1, in the same change. That is the hills, the physics, the release grading, or the physics clock. The version is part of every course code and seed: links from before a bump say the course has changed, and ghosts from the old version stop playing. A ghost is only presses, so it replays correctly only on the rules it was recorded on.

`core/version.test.ts` enforces this. It pins a fingerprint of the rules (`core/fingerprint.ts`: the tuning, sample hills, and a 4-minute autopilot ride) to each version. When it fails, raise the version and add a line with the new fingerprint. Never edit an old line. A change to drawing, sound, the camera, or the overlay does not change the fingerprint, so it keeps the version, and players keep their ghosts.
