// Sound for Snow Line: all synthesized with the Web Audio API, no files. Off
// until the player turns it on (browsers only start audio after a click or a
// key, and the toggle is that click).
//
// Two groups, each on its own gain, so a group can be cut without code:
// - core: the wind and the rewards. Wind rises with speed and makes each jump
//   a moment of quiet: it fades as you climb into the air, is nearly silent at
//   the top, and returns as you fall and dive back to the ground. Perfect and
//   good chimes (the perfect chime climbs with the chain), the Flow chord and
//   the Flow pad, the best-jump sting, a soft snow touch on landing, and a
//   light crunch when casing.
// - extras: very frequent sounds that may prove too repetitive or noisy. The
//   snow-carve hiss (holding on the ground), the lift-off whoosh, and the
//   clean-landing tick.
import {
  FLOW_CHORD,
  PAD_CHORD,
  RECORD_RUN,
  airWindLevel,
  chainNote,
  flowNote,
  landingLevel,
  windFrequency,
  windLevel,
} from '../core/sound-map'

/** Live sound settings, read every frame (the dev tuning panel writes them). */
export const SOUND = {
  /** Master volume, 0 to 1. */
  volume: 0.5,
  /** The wind's own level, 0 to 1, under the master volume. */
  wind: 0.35,
  /** The extras group: 1 on, 0 off. */
  extras: 1,
}

export type SoundEvent =
  | { type: 'perfect'; chain: number }
  | { type: 'good' }
  | { type: 'flow' }
  | { type: 'best' }
  | { type: 'land'; jump: number }
  | { type: 'case' }
  | { type: 'clean' }
  | { type: 'liftoff' }

/** What the continuous sounds follow, every frame. */
export type SoundState = {
  riding: boolean
  speed: number
  grounded: boolean
  /** The button is held. */
  carving: boolean
  flowTime: number
  /** Upward speed (negative when falling), and height above the ground, in the air. */
  vy: number
  height: number
}

export type Sound = {
  setOn: (on: boolean) => void
  /** Resumes audio after a key or a tap, where a browser started it suspended. */
  unlock: () => void
  update: (state: SoundState) => void
  play: (event: SoundEvent) => void
  dispose: () => void
}

type Graph = {
  ctx: AudioContext
  master: GainNode
  core: GainNode
  extras: GainNode
  noise: AudioBuffer
  wind: { filter: BiquadFilterNode; gain: GainNode }
  carve: { gain: GainNode }
  pad: { gain: GainNode }
}

/** A little variety: the same sound many times a minute tires the ear. */
const vary = (amount: number) => 1 + (Math.random() * 2 - 1) * amount

export function createSound(): Sound {
  let g: Graph | null = null
  let on = false
  let lastBeat = -1
  let inFlow = false

  function build(): Graph | null {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    const ctx = new AC()
    const master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    const core = ctx.createGain()
    core.connect(master)
    const extras = ctx.createGain()
    extras.connect(master)

    // Two seconds of white noise, looped, for wind, carving, and bursts.
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

    const loop = () => {
      const src = ctx.createBufferSource()
      src.buffer = noise
      src.loop = true
      src.start()
      return src
    }

    // Wind: band-passed noise; louder and brighter with speed, quiet in the air.
    const windFilter = ctx.createBiquadFilter()
    windFilter.type = 'bandpass'
    windFilter.Q.value = 0.8
    const windGain = ctx.createGain()
    windGain.gain.value = 0
    loop().connect(windFilter).connect(windGain).connect(core)

    // Carving: high-passed noise, a snow hiss while the button is held.
    const carveFilter = ctx.createBiquadFilter()
    carveFilter.type = 'highpass'
    carveFilter.frequency.value = 3000
    const carveGain = ctx.createGain()
    carveGain.gain.value = 0
    loop().connect(carveFilter).connect(carveGain).connect(extras)

    // The Flow pad: a soft, low chord of slightly detuned triangles.
    const padFilter = ctx.createBiquadFilter()
    padFilter.type = 'lowpass'
    padFilter.frequency.value = 900
    const padGain = ctx.createGain()
    padGain.gain.value = 0
    padFilter.connect(padGain).connect(core)
    PAD_CHORD.forEach((f, i) => {
      for (const cents of [-6, 6]) {
        const o = ctx.createOscillator()
        o.type = 'triangle'
        o.frequency.value = f
        o.detune.value = cents + i
        o.connect(padFilter)
        o.start()
      }
    })

    return {
      ctx,
      master,
      core,
      extras,
      noise,
      wind: { filter: windFilter, gain: windGain },
      carve: { gain: carveGain },
      pad: { gain: padGain },
    }
  }

  /** A short pitched note with a quick attack and a soft decay. */
  function tone(
    graph: Graph,
    freq: number,
    opts: {
      type?: OscillatorType
      gain: number
      decay: number
      attack?: number
      when?: number
      to?: GainNode
    }
  ) {
    const { ctx } = graph
    const t = ctx.currentTime + (opts.when ?? 0)
    const o = ctx.createOscillator()
    o.type = opts.type ?? 'sine'
    o.frequency.value = freq
    o.detune.value = (Math.random() * 2 - 1) * 8
    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, t)
    env.gain.exponentialRampToValueAtTime(opts.gain * vary(0.1), t + (opts.attack ?? 0.012))
    env.gain.exponentialRampToValueAtTime(0.0001, t + opts.decay)
    o.connect(env).connect(opts.to ?? graph.core)
    o.start(t)
    o.stop(t + opts.decay + 0.05)
  }

  /** A burst of filtered noise, swept from one frequency to another. */
  function burst(
    graph: Graph,
    opts: {
      type: BiquadFilterType
      from: number
      to?: number
      gain: number
      decay: number
      out: GainNode
    }
  ) {
    const { ctx } = graph
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = graph.noise
    src.playbackRate.value = vary(0.1)
    const filter = ctx.createBiquadFilter()
    filter.type = opts.type
    filter.frequency.setValueAtTime(opts.from, t)
    if (opts.to) filter.frequency.exponentialRampToValueAtTime(opts.to, t + opts.decay)
    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, t)
    env.gain.exponentialRampToValueAtTime(opts.gain * vary(0.15), t + 0.01)
    env.gain.exponentialRampToValueAtTime(0.0001, t + opts.decay)
    src.connect(filter).connect(env).connect(opts.out)
    src.start(t, Math.random() * 1.5)
    src.stop(t + opts.decay + 0.05)
  }

  function onVisibility() {
    if (!g) return
    if (document.hidden) void g.ctx.suspend()
    else if (on) void g.ctx.resume()
  }
  document.addEventListener('visibilitychange', onVisibility)

  return {
    setOn(next) {
      on = next
      if (next && !g) g = build()
      if (!g) return
      const t = g.ctx.currentTime
      g.master.gain.cancelScheduledValues(t)
      g.master.gain.setTargetAtTime(next ? SOUND.volume : 0, t, 0.05)
      if (next) void g.ctx.resume()
    },
    unlock() {
      if (on && g && g.ctx.state !== 'running' && !document.hidden) void g.ctx.resume()
    },
    update(s) {
      if (!g || !on) return
      const t = g.ctx.currentTime
      const ease = (p: AudioParam, v: number, time = 0.08) => p.setTargetAtTime(v, t, time)
      ease(g.master.gain, SOUND.volume)
      inFlow = s.riding && s.flowTime > 0
      ease(g.extras.gain, SOUND.extras ? (inFlow ? 0.25 : 1) : 0, 0.45)
      const ground = windLevel(s.speed)
      const wind = !s.riding ? 0 : s.grounded ? ground : airWindLevel(s.speed, s.vy, s.height)
      // A slow fade into the quiet of a climb; a quicker swell back as you fall.
      const windGain = (inFlow ? 0.17 : 0.3) * SOUND.wind
      ease(
        g.wind.gain.gain,
        wind * windGain,
        wind * windGain < g.wind.gain.gain.value ? 0.25 : 0.12
      )
      // Quieter is also darker: the wind's brightness follows its level.
      ease(
        g.wind.filter.frequency,
        windFrequency(s.speed) * (0.5 + 0.5 * (wind / (ground || 1))),
        0.2
      )
      ease(g.carve.gain.gain, s.riding && s.grounded && s.carving ? 0.06 + ground * 0.08 : 0, 0.05)
      ease(g.pad.gain.gain, inFlow ? 0.052 : 0, inFlow ? 0.7 : 1.05)
      // Follow the ride's clock. If a frame is late, skip missed notes
      // instead of playing a cluster. No timers can outlive the ride.
      const beat = inFlow ? Math.floor(s.flowTime / 0.72) : -1
      if (beat !== lastBeat && beat >= 0) {
        const note = flowNote(beat, s.height, s.carving)
        if (note) {
          tone(g, note, { gain: 0.13, attack: 0.084, decay: 3.8 })
          tone(g, note * 2, { gain: 0.035, attack: 0.04, decay: 2.2 })
        }
      }
      lastBeat = beat
    },
    play(e) {
      if (!g || !on) return
      switch (e.type) {
        case 'perfect': {
          const f = chainNote(e.chain)
          tone(g, f, { gain: inFlow ? 0.075 : 0.17, decay: 1.25 })
          tone(g, f * 2, { gain: 0.05, decay: 0.45 })
          break
        }
        case 'good':
          tone(g, 392, { type: 'triangle', gain: 0.1, decay: 0.35 })
          break
        case 'flow':
          FLOW_CHORD.forEach((f, i) =>
            tone(g!, f, { gain: 0.07, attack: 0.1, decay: 2.9, when: i * 0.19 })
          )
          tone(g, 261.63, { type: 'triangle', gain: 0.065, decay: 2.2 })
          break
        case 'best':
          // A new best: a quick rising arpeggio (G, C, E, G), the last note
          // held, with a bright octave over it. Shorter than the Flow chord.
          RECORD_RUN.forEach((f, i) =>
            tone(g!, f, {
              gain: 0.14,
              decay: i === RECORD_RUN.length - 1 ? 1 : 0.35,
              when: i * 0.075,
            })
          )
          tone(g, RECORD_RUN[RECORD_RUN.length - 1] * 2, { gain: 0.04, decay: 0.8, when: 0.225 })
          break
        case 'land':
          // A soft, muffled snow touch: no thud.
          burst(g, {
            type: 'lowpass',
            from: 600,
            gain: 0.05 * landingLevel(e.jump),
            decay: 0.12,
            out: g.core,
          })
          break
        case 'case':
          // A light snowy crunch, so a bad landing still sounds different.
          burst(g, { type: 'lowpass', from: 1000, gain: 0.12, decay: 0.15, out: g.core })
          break
        case 'clean':
          tone(g, 2637, { type: 'triangle', gain: 0.05, decay: 0.08, to: g.extras })
          break
        case 'liftoff':
          burst(g, { type: 'bandpass', from: 500, to: 1800, gain: 0.12, decay: 0.3, out: g.extras })
          break
      }
    },
    dispose() {
      document.removeEventListener('visibilitychange', onVisibility)
      void g?.ctx.close()
      g = null
    },
  }
}
