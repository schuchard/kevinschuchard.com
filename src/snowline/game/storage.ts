// What Snow Line keeps in this browser: the best ride, jump, and Flow, and the
// ghosts. Storage can be missing or full; then the game plays the same, it
// just forgets.
import { keepGhost, parseGhosts, type Ghost } from '../core/ghost'

const KEYS = {
  best: 'snowline:best',
  bestJump: 'snowline:best-jump',
  bestFlow: 'snowline:best-flow',
  /** Perfect releases ever: the valley cue hides once there are enough. */
  perfects: 'snowline:perfect-releases',
  ghost: 'snowline:ghost',
} as const

/** Forgets everything above, old `hairline:` keys too: the game as on a first visit. */
export function clearProgress(): void {
  try {
    const store = window.localStorage
    for (const key of Object.values(KEYS)) {
      store.removeItem(key)
      store.removeItem(key.replace(/^snowline:/, 'hairline:'))
    }
  } catch {
    /* storage unavailable */
  }
}

/** A record kept as a number. */
export type RecordKey = 'best' | 'bestJump' | 'bestFlow' | 'perfects'

// Keys from before the rename (hairline:) still count until the next write.
function read(key: string): string | null {
  try {
    const store = window.localStorage
    return store.getItem(key) ?? store.getItem(key.replace(/^snowline:/, 'hairline:'))
  } catch {
    return null
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    /* storage unavailable or full */
  }
}

/** A record, or 0 when there is none. */
export function readRecord(key: RecordKey): number {
  return Number(read(KEYS[key])) || 0
}

export function writeRecord(key: RecordKey, value: number): void {
  write(KEYS[key], String(value))
}

/** The kept ghosts, one per course, newest first. */
function readGhosts(): Ghost[] {
  try {
    return parseGhosts(JSON.parse(read(KEYS.ghost) ?? 'null'))
  } catch {
    return []
  }
}

/** The ghost kept for a course, if any. */
export function readGhost(seed: number): Ghost | null {
  return readGhosts().find((g) => g.seed === seed) ?? null
}

/** Keeps `ghost` in place of any older ghost on its course. */
export function saveGhost(ghost: Ghost): void {
  write(KEYS.ghost, JSON.stringify(keepGhost(readGhosts(), ghost)))
}
