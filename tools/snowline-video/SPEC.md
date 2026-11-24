# Spec: Snow Line for X

GOAL: a viewer on X sees the line on a real home page turn into a ski slope, hears the run build into Flow, and wants to try one ride.
OUTPUT: HyperFrames, 1920 x 1080, 60 fps (the game scrolls fast; 30 fps judders).
TIME: ~25.2 s x 60 = ~1515 frames. No music: the game's sound is the clock.
LOOK: the site itself. Ground #ffffff, ink oklch(15% 0 0), muted oklch(46% 0 0), accent oklch(50% 0.085 255) only on the URL in the end card.
Mona Sans Variable (the site's face): end-card title 168 px / 640 weight / -3% tracking; URL 54 px / 500; line 36 px / 450 muted.
Medium: the real site and the real game, captured on a virtual clock in headless Chrome at a 1280 x 720 layout, 1.5x scale. Nothing redrawn.
OBJECTS: the home page (photo, Timeline rows, the rule); the skier; the hills; the Flow ring and snow; a pointer arrow (the only drawn object) 64 px tall, black with a white edge.
MOTION: pointer move: power3.inOut, 36 frames; click: scale 1 → 0.86 → 1 over 8 frames.
End-card wipe: clip-path inset from the rule line upward, power4.out, 30 frames; title rises 24 px with the wipe, URL 8 frames after.
SHOTS:
0.00-2.00 page, still. Pointer enters from lower right at 0.3 s, reaches the rule at 1.5 s, hover hint shows the skier on the rule; click lands on 2.00. Sound: silent, click tick.
2.00-3.70 the zoom into the line (the game's own intro, 1.15 s): page scales up around the rule and fades; the line becomes the hill. Sound: wind opens.
3.70-7.00 first drop: hold down the hill, let go at the bottom: "Perfect" chime 1 (4.54 s), launch, second perfect at 6.71 s → Flow (chord, ring, snow).
7.00-21.6 Flow: faster, bigger air, perfect releases at 11.73 s and 16.52 s. Reads: the HUD (distance, Flow) is the game's own.
21.6-22.5 Escape: the game zooms back out to the page (the game's outro).
22.6-25.2 end card wipes up from the rule over the page: "Snow Line" / "kevinschuchard.com/play-snowline" / "A new course every day". Held 2.2 s.
BANNED: the defaults in spec.md; a title over a dimmed screenshot; any redrawn game UI; captions over the gameplay; music under the game's sound; a logo in a corner.
QA: 0.0 (thumbnail: page with pointer), 1.9 (hover hint), 2.6 (zoom mid-way), 4.6 (first perfect), 6.8 (Flow ring), 12.0 (big air in Flow), 22.0 (zoom back out), 24.5 (end card held).
