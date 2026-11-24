# Review: Snow Line for X

Delivered: renders/snowline-x.mp4 (1920x1080, 60 fps, H.264 + AAC, 21.85 s, 9.9 MB).

## Creative calls

- Storyline A (the line becomes the hill), one continuous take. Not built: B (Current mood) and C (Hold. Let go. Fly.), see STORYLINES.md.
- Everything on screen is the real site and the real game, captured in headless Chrome on a virtual clock (rig/capture.mjs). Drawn: the pointer and the end card only.
- The ride is today's course (10-2026-11-24) with presses planned on the game's physics (rig/presses.ts). Each jump is planned in the air (dive, ease, dive) so it lands clean, 37-42% down the far slope along its line, then holds to the valley and releases there. 4 clean landings, 4 perfect releases, Flow from 2.9 s into the ride to the end.
- Presses sit a quarter step into their physics step; on the half-step boundary they rounded into the next step and the page drifted from the plan. rig/replay.mjs replays a plan the way the page does; the capture logs the HUD each second to compare.
- Captured at a 1280x720 layout at 1.5x so the page and the skier read at phone size. Light theme.
- No music: the game's own Web Audio (rendered offline, in step with the frames) is the soundtrack.

## Measured vs looked at

- Measured: check passes with 0 errors; loudness -14.4 LUFS integrated, true peak -2.2 dBFS; 60 fps, 1311 frames; page HUD matches the replay (1.86 km, Flow 11.4 s at 18 s).
- Looked at: beat, seam and phone sheets; frames around the landings at 9.4 and 14.3 s; the end card at 19.3 and 20.8 s.
- Not checked: nobody listened to the sound. The audio is the game's own synthesis, aligned by the rig's clock (audio starts at 1.983 s, when the game opened).

## Weakest shot

- 0-2 s: on a phone the home page is dense and small. With more time: start pushed in on the rule and the hover hint, then pull back as the pointer arrives.
- The page text during the outro (18.3-19.2 s) is still settling when the card starts; fine at speed.

## Warnings kept

- nested_structure_needs_subcomposition (pointer, end card): a Studio editing hint only; the render is unaffected.
