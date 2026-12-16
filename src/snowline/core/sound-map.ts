// How the ride maps to sound in Snow Line: levels and notes. Pure, so tests can
// pin it; the audio itself (Web Audio, synthesized, no files) is in
// ../game/sound.ts.

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** A major pentatonic run up from C5: each perfect release in a chain is one note higher. */
const CHAIN_SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51]

/** The chime for a perfect release, by its place in the chain (1 is the first). */
export function chainNote(chain: number): number {
  return CHAIN_SCALE[clamp(Math.round(chain) - 1, 0, CHAIN_SCALE.length - 1)]
}

/** The Flow chord (C major, with the octave), played upward on entering Flow. */
export const FLOW_CHORD = [523.25, 659.25, 783.99, 1046.5]

/** A new best: G5, C6, E6, G6, played quickly upward. */
export const RECORD_RUN = [783.99, 1046.5, 1318.51, 1567.98]

/** The Flow pad under the wind: a soft C major seventh, low. */
export const PAD_CHORD = [130.81, 196, 246.94, 329.63]

/** Wind, 0 to 1: silent when slow, full at high speed. */
export function windLevel(speed: number): number {
  return clamp((speed - 150) / 1200, 0, 1)
}

/** The wind's brightness (a band-pass centre, Hz): it rises with speed. */
export function windFrequency(speed: number): number {
  return 300 + 1500 * windLevel(speed)
}

/** How loud a landing's snow touch is, 0.3 to 1, by the length of the jump in metres. */
export function landingLevel(jumpMetres: number): number {
  return clamp(0.3 + jumpMetres / 80, 0.3, 1)
}

/**
 * Wind in the air, 0 to 1: the jump as a moment of quiet. Shooting up, the
 * wind fades the higher you go; at the top of a big jump it is nearly silent. Falling, it comes
 * back with the fall speed (faster while diving), and swells as the ground
 * comes near, so it is back to full on landing.
 *
 * `vy` is upward speed (negative when falling); `height` is above the ground.
 */
export function airWindLevel(speed: number, vy: number, height: number): number {
  const full = windLevel(speed)
  const quiet = 0.08
  if (vy >= 0) {
    // Climbing: the higher, the quieter. A small hop stays loud, so bumps do
    // not make the wind flutter.
    const up = clamp(height / 180, 0, 1)
    return full * (1 - up * (1 - quiet))
  }
  const falling = clamp(-vy / 900, 0, 1)
  const near = clamp(1 - height / 260, 0, 1)
  return full * clamp(quiet + falling * 0.75 + near * 0.6, quiet, 1)
}

// Each phrase leaves space for the wind. A long flight lifts the melody
// one octave. A held dive brings it down to the lower strings.
const PHRASE = [0, 2, null, 4, 3, null, 2, 1, 0, null, 3, 5, null, 4, 2, null]
export function flowNote(beat: number, height: number, held: boolean): number | null {
  const note = PHRASE[beat % PHRASE.length]
  if (note === null) return null
  return CHAIN_SCALE[note] / (held ? 4 : height > 115 ? 1 : 2)
}
