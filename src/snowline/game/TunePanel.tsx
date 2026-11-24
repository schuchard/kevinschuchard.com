// A short set of physics sliders for Snow Line, shown only in the dev server.
// Each slider writes straight into the live settings, so a change applies
// mid-ride. Changes persist in this browser; "Copy changes" puts the changed
// values on the clipboard so they can be made the defaults in code.
import { useState, type CSSProperties } from 'react'
import { FLOW, PHYSICS, RELEASE } from '../core/ride'
import { LOOK } from './draw'
import { SOUND } from './sound'
// The panel's styles load with the panel, so production never has them.
import './tune.css'

type Settings = Record<string, number>
const P = PHYSICS as unknown as Settings
const R = RELEASE as unknown as Settings
const F = FLOW as unknown as Settings
const SND = SOUND as unknown as Settings
const L = LOOK as unknown as Settings

/** Flow's launch lift grows with its top speed, at the ratio set in code. */
const FLOW_LIFT_PER_TOP = (F.lift - 1) / (F.topSpeed - 1)

type Slider = {
  id: string
  label: string
  hint: string
  min: number
  max: number
  step: number
  get: () => number
  set: (v: number) => void
}

const SLIDERS: Slider[] = [
  {
    id: 'boost',
    label: 'Boost effect',
    hint: '0 trail only, 1 glow pulse',
    min: 0,
    max: 1,
    step: 1,
    get: () => L.boost,
    set: (v) => (L.boost = v),
  },
  {
    id: 'dive',
    label: 'Dive power',
    hint: 'How much speed holding down a hill adds',
    min: 100,
    max: 1600,
    step: 25,
    get: () => P.dive,
    set: (v) => (P.dive = v),
  },
  {
    id: 'climb',
    label: 'Climb slowdown',
    hint: 'How much a climb costs when you let go',
    min: 0,
    max: 400,
    step: 10,
    get: () => P.gravity,
    set: (v) => (P.gravity = v),
  },
  {
    id: 'height',
    label: 'Jump height',
    hint: 'Higher lets big jumps climb higher before they ease off',
    min: 200,
    max: 2000,
    step: 25,
    get: () => P.launchKnee,
    set: (v) => (P.launchKnee = v),
  },
  {
    id: 'air',
    label: 'Air gravity',
    hint: 'Lower is floatier',
    min: 150,
    max: 1000,
    step: 10,
    get: () => P.airGravity,
    set: (v) => (P.airGravity = v),
  },
  {
    id: 'timing',
    label: 'Timing window (s)',
    hint: 'Perfect window; Good is twice as wide',
    min: 0.03,
    max: 0.2,
    step: 0.005,
    get: () => R.perfect,
    set: (v) => {
      R.perfect = v
      R.good = v * 2
    },
  },
  {
    id: 'chain',
    label: 'Perfects to Flow',
    hint: 'Perfect releases in a row it takes to reach Flow',
    min: 1,
    max: 6,
    step: 1,
    get: () => F.chain,
    set: (v) => (F.chain = v),
  },
  {
    id: 'flow',
    label: 'Flow boost',
    hint: 'Top speed and jump height in Flow',
    min: 1,
    max: 2.5,
    step: 0.05,
    get: () => F.topSpeed,
    set: (v) => {
      F.topSpeed = v
      F.lift = 1 + (v - 1) * FLOW_LIFT_PER_TOP
    },
  },
  {
    id: 'volume',
    label: 'Sound volume',
    hint: 'All sound, when Sound is on',
    min: 0,
    max: 1,
    step: 0.05,
    get: () => SND.volume,
    set: (v) => (SND.volume = v),
  },
  {
    id: 'wind',
    label: 'Wind volume',
    hint: 'The wind alone, under Sound volume',
    min: 0,
    max: 1,
    step: 0.05,
    get: () => SND.wind,
    set: (v) => (SND.wind = v),
  },
  {
    id: 'extras',
    label: 'Extra sounds',
    hint: '1 on, 0 off: carving hiss, lift-off whoosh, clean tick',
    min: 0,
    max: 1,
    step: 1,
    get: () => SND.extras,
    set: (v) => (SND.extras = v),
  },
]

const STORE = 'snowline:tune2'
/** The values in code, captured before any saved changes are applied. */
const DEFAULTS: Record<string, number> = Object.fromEntries(SLIDERS.map((s) => [s.id, s.get()]))

function readSaved(): Record<string, number> {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORE) ?? '{}') as unknown
    return saved && typeof saved === 'object' ? (saved as Record<string, number>) : {}
  } catch {
    return {}
  }
}

function writeSaved(values: Record<string, number>) {
  try {
    window.localStorage.setItem(STORE, JSON.stringify(values))
  } catch {
    /* storage unavailable */
  }
}

const isChanged = (id: string, v: number) => Math.abs(v - DEFAULTS[id]) > 1e-9

// Saved changes apply as soon as the panel loads.
for (const [id, value] of Object.entries(readSaved())) {
  const slider = SLIDERS.find((s) => s.id === id)
  if (slider && typeof value === 'number' && Number.isFinite(value)) slider.set(value)
}

function restoreDefaults() {
  for (const s of SLIDERS) s.set(DEFAULTS[s.id])
}

/** "+25%", "−10%": how far a value is from its default. */
function difference(v: number, def: number): string {
  if (def === 0) return `${v > 0 ? '+' : '−'}${Math.abs(v)}`
  const pct = Math.round(((v - def) / Math.abs(def)) * 100)
  return `${pct > 0 ? '+' : pct < 0 ? '−' : '±'}${Math.abs(pct)}%`
}

const show = (n: number, step: number) =>
  step >= 1 ? String(Math.round(n)) : String(+n.toFixed(3))

export function TunePanel() {
  const [open, setOpen] = useState(true)
  const [values, setValues] = useState<Record<string, number>>(() =>
    Object.fromEntries(SLIDERS.map((s) => [s.id, s.get()]))
  )
  const [copied, setCopied] = useState(false)
  const changed = Object.fromEntries(Object.entries(values).filter(([k, v]) => isChanged(k, v)))

  function set(s: Slider, value: number) {
    s.set(value)
    const next = { ...values, [s.id]: value }
    setValues(next)
    writeSaved(Object.fromEntries(Object.entries(next).filter(([k, v]) => isChanged(k, v))))
  }

  function reset() {
    restoreDefaults()
    setValues({ ...DEFAULTS })
    writeSaved({})
  }

  function copy() {
    void navigator.clipboard?.writeText(JSON.stringify(changed, null, 2)).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1200)
    })
  }

  return (
    <aside className="sl-tune" aria-label="Physics tuning">
      {/* After a click, hand the keys back to the game: Space must not press a button. */}
      <div
        className="sl-tune-head"
        onPointerUp={(e) => {
          if (e.target instanceof HTMLButtonElement) e.target.blur()
        }}
      >
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}>
          Tune {open ? '−' : '+'}
        </button>
        {open && (
          <>
            <button type="button" onClick={copy}>
              {copied ? 'Copied' : `Copy changes (${Object.keys(changed).length})`}
            </button>
            <button type="button" onClick={reset}>
              Reset
            </button>
          </>
        )}
      </div>
      {open &&
        SLIDERS.map((s) => {
          const v = values[s.id]
          const def = DEFAULTS[s.id]
          const changedNow = isChanged(s.id, v)
          // Where the default sits on the track, as a share of its width.
          const at = (def - s.min) / (s.max - s.min)
          return (
            <label key={s.id} className={changedNow ? 'is-changed' : undefined}>
              <span>
                {s.label}
                <output>
                  {show(v, s.step)}
                  {changedNow && (
                    <em>
                      {' '}
                      (default {show(def, s.step)}, {difference(v, def)})
                    </em>
                  )}
                </output>
              </span>
              <span className="sl-tune-track" style={{ '--at': at } as CSSProperties}>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={v}
                  onChange={(e) => set(s, Number(e.currentTarget.value))}
                  // After a drag, hand the keys back to the game.
                  onPointerUp={(e) => e.currentTarget.blur()}
                />
                <i aria-hidden="true" title={`Default: ${show(def, s.step)}`} />
              </span>
              <small>{s.hint}</small>
            </label>
          )
        })}
    </aside>
  )
}
