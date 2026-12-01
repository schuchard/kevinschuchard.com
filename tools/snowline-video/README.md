# Snow Line video

A short video of Snow Line for social posts, made with [HyperFrames](https://hyperframes.heygen.com). The video shows the real site and the real game: a headless Chrome records them frame by frame on a virtual clock, and the game's own Web Audio is rendered offline in step with the frames. Only the pointer and the end card are drawn (`index.html`).

The plan for the video is in `STORYLINES.md`, `SPEC.md`, and `STORYBOARD.md`. Notes from the last render are in `REVIEW.md`.

## Requirements

- The site's dependencies (`pnpm install` at the repo root). The rig imports the game's physics from `src/snowline/core`.
- Google Chrome at `/Applications/Google Chrome.app`, and `ffmpeg` on the path.
- `pnpm install --ignore-workspace` in this folder.

## Make the video

1. **Plan the ride.** `pnpm plan [course] [seconds]`, for example `pnpm plan 10-2026-11-24 16`. This writes `rig/presses.json`: the times when the button goes down and up. For each jump, the planner tries dive plans on a copy of the ride and keeps the one that lands clean on the downslope, does not bounce, and holds to the valley so the release grades. Each run takes about a minute.
2. **Start the site.** `pnpm exec vite dev --port 5733 --strictPort` at the repo root.
3. **Capture.** `pnpm capture`. This writes `rig/frames/`, `rig/game-audio.wav`, and `rig/timing.json`, and prints the game's HUD once a second. Use `--every 30 --out dry` for a fast test that keeps fewer frames.
4. **Check the capture.** `pnpm replay` prints the planned ride once a second. The lines must agree with the HUD lines from the capture. If they do not, the page did not ride the plan.
5. **Encode.** `pnpm encode` writes `assets/gameplay.mp4` and `assets/game-sound.wav`.
6. **Set the times.** When the length of the ride changes, change the durations in `index.html` to agree with `rig/timing.json`: the root, the video, the audio (`total - audioOffset`), and the end card (it starts about 0.85 s after `escape`).
7. **Render.** `npx hyperframes render --fps 60 --quality delivery -o renders/snowline.mp4`.

## Feature clips

Short videos of one feature each, for release posts. Each one is its own HyperFrames project in `features/<name>/` (`menu`, `flow`, `best`): a title card, the real game, and the end card. Each project's `assets/fonts` is a link to this folder's `assets/fonts`, so the font is kept once. HyperFrames does not load files through a `../` path above a project, but it follows the link.

1. **Write the clip.** `rig/clips.json` holds each clip as a script: the window size, what the browser kept before the visit (records, sound), and timed steps. A step moves the mouse to an element (`move`), clicks it (`click`), presses a key (`key`), moves the mouse off the page (`away`), starts the planned ride from `presses.json` (`ride`, the second of the plan to start from), stops the plan (`stop`), or writes where elements are (`mark`, a list of selectors). `shots` saves still frames instead, for before and after pictures.
2. **Start the site** as for the film, on port 5733.
3. **Record.** `node rig/clip.mjs <name>`. This opens `/?play=true`, plays the lead-in (the zoom), then records `rig/clips/<name>/frames/`, `audio.wav`, and `clip.json`: the timing, and where each clicked element was, in video pixels. Add `--url` for another server (`main`, for a before picture) and `--out` for another folder.
4. **Encode** the frames to `features/<name>/assets/gameplay.mp4` and the audio, from the lead (1.6 s) on, to `assets/game-sound.wav`, as `rig/encode.mjs` does for the film.
5. **The release video.** `features/update/` is the menu and one ride in one video, with captions, and a camera that zooms into each feature. Its clips, `update-menu` and `update-ride`, are recorded at 3x (2880 x 1620) so the zooms stay sharp; `mark` steps write where the features are to `clip.json`, and a `stop` step ends the planned presses before R ends the ride. Encode them with `node rig/encode-clip.mjs update-menu features/update/assets menu` and `node rig/encode-clip.mjs update-ride features/update/assets ride`.
6. **Render.** In `features/<name>/`: `npx hyperframes check`, then `npx hyperframes render --quality delivery -o renders/snowline-<name>.mp4`. When a clip's length or its clicks change, change the times in its `index.html` to agree with `clip.json`.

The rig's clock moves CSS transitions and animations, and the Web Animations API, frame by frame with the game (`rig/lib.mjs`), so the menu fade and the record pops are the same on every take. Keys go to the focused element, as a real key press does, so Escape reaches the menu before the game.

Record at 60 fps for a smooth video. The ride is the same at any frame rate once the game is in play, but the zoom in is not: the game takes at most 50 ms from one frame, so below 20 fps the zoom is longer on the rig's clock (2.3 s at 10 fps, not 1.15 s). A press in the zoom does not start a ride. `clip.mjs` and `capture.mjs` stop with an error when a planned press comes before play; start the ride later or raise the frame rate.

## Things that can break the rig

- `rig/capture.mjs` finds the game by the class names `.sl-trigger` and `.sl-stats`. If they change, change the rig.
- A press must not be on the half-step boundary of a physics step: rounding can move it to the next step, and the page then rides differently from the plan. The planner puts each press a quarter step into its step.
- A change to `COURSE_VERSION` changes the course code. Plan again with the new code.
