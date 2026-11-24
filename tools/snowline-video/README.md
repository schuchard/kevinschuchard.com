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

## Things that can break the rig

- `rig/capture.mjs` finds the game by the class names `.sl-trigger` and `.sl-stats`. If they change, change the rig.
- A press must not be on the half-step boundary of a physics step: rounding can move it to the next step, and the page then rides differently from the plan. The planner puts each press a quarter step into its step.
- A change to `COURSE_VERSION` changes the course code. Plan again with the new code.
