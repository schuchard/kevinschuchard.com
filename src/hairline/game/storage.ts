// What Hairline keeps in this browser: the best ride, jump, and Flow, and the
// ghosts. Storage can be missing or full; then the game plays the same, it
// just forgets.
import { keepGhost, parseGhosts, type Ghost } from '../core/ghost'

const KEYS = {
  best: 'hairline:best',
  bestJump: 'hairline:best-jump',
  bestFlow: 'hairline:best-flow',
  ghost: 'hairline:ghost',
} as const

/** A record kept as a number. */
export type RecordKey = 'best' | 'bestJump' | 'bestFlow'

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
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
