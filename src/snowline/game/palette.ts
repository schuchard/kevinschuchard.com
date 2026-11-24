// The page's colours, read from its CSS tokens, so the game matches the theme.
import type { Palette } from './draw'

export function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement)
  const get = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback
  return {
    fg: get('--fg', '#222'),
    muted: get('--fg-muted', '#6b6b6b'),
    accent: get('--accent', '#5e81ac'),
    bg: get('--bg', '#fff'),
  }
}
