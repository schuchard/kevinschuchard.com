import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import satori from 'satori'
import { Resvg } from '@resvg/resvg-js'

/**
 * The KS mark: a solid square with heavy letters set in its lower-right corner.
 * The layout is a nod to the JavaScript logo (the author's first language); the
 * colors are the site's own accent, not JS yellow.
 *
 * One renderer makes every raster and vector copy of the mark (favicons, app
 * icons, share cards), so they stay the same shape. The header draws the same
 * mark in CSS (`.sg-mark-tile` in src/styles/site.css) with the live tokens.
 *
 * Relative imports only: `vite.config.ts` loads the share-card plugin, which
 * imports this file, and the config loader does not resolve the `@/` aliases.
 */
export type MarkColors = { tile: string; letters: string }

// The --accent and --bg tokens from src/styles/app.css, as hex for the renderer.
export const MARK_COLORS = {
  light: { tile: '#416593', letters: '#ffffff' },
  dark: { tile: '#81a1c1', letters: '#1b1f27' },
} as const satisfies Record<string, MarkColors>

export type MarkNode = {
  type: string
  props: { style?: Record<string, unknown>; children?: unknown }
}

/**
 * Letter size and corner margins, as fractions of the tile edge.
 * - `standard`: the JS logo's proportions (caps about 0.42 of the tile).
 * - `small`: 32px and under. Bigger letters, tighter margins, so 16px stays legible.
 * - `maskable`: an app icon that the platform may crop to a circle of radius
 *   0.4. The letters sit inside that safe zone.
 */
const LAYOUTS = {
  standard: { fontSize: 0.56, right: 0.06, bottom: 0.07 },
  small: { fontSize: 0.66, right: 0.04, bottom: 0.04 },
  maskable: { fontSize: 0.36, right: 0.22, bottom: 0.22 },
} as const
export type MarkLayout = keyof typeof LAYOUTS

// Mona Sans 800 at line-height 1: the baseline sits this far (in em) above the
// bottom of the line box. Measured from the rendered glyph paths.
const BASELINE_GAP = 0.105

/** The mark as a satori element, `size` pixels square. */
export function markNode(
  size: number,
  colors: MarkColors,
  layout: MarkLayout = size <= 32 ? 'small' : 'standard'
): MarkNode {
  const l = LAYOUTS[layout]
  const fontSize = size * l.fontSize
  const letters: MarkNode = {
    type: 'div',
    props: {
      style: {
        marginRight: size * l.right,
        marginBottom: size * l.bottom - fontSize * BASELINE_GAP,
        lineHeight: 1,
      },
      children: 'KS',
    },
  }
  return {
    type: 'div',
    props: {
      style: {
        width: size,
        height: size,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'flex-end',
        background: colors.tile,
        color: colors.letters,
        fontFamily: 'Mona Sans',
        fontWeight: 800,
        fontSize,
        letterSpacing: '-0.03em',
      },
      children: letters,
    },
  }
}

const require = createRequire(import.meta.url)
type SatoriFont = { name: string; data: Buffer; weight: 400 | 700 | 800; style: 'normal' }
let fonts: SatoriFont[] | undefined

/** Mona Sans at the weights the mark and the share cards use. */
export const markFonts = () =>
  (fonts ??= ([400, 700, 800] as const).map((weight) => ({
    name: 'Mona Sans',
    data: readFileSync(
      require.resolve(`@fontsource/mona-sans/files/mona-sans-latin-${weight}-normal.woff`)
    ),
    weight,
    style: 'normal' as const,
  })))

/** Renders a satori element to SVG. Text becomes paths, so the SVG needs no font. */
export function toSvg(node: MarkNode, width: number, height = width): Promise<string> {
  // satori types its input as a ReactNode; the plain element tree is what it reads.
  return satori(node as unknown as Parameters<typeof satori>[0], {
    width,
    height,
    fonts: markFonts(),
  })
}

/**
 * Renders an SVG from `toSvg` to PNG. Its text is already paths, so resvg needs no
 * font. By default resvg reads every system font for each image (about 1.5 s on macOS).
 */
export function svgToPng(svg: string, width: number): Buffer {
  return new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: { loadSystemFonts: false },
  })
    .render()
    .asPng()
}

// Placeholder colors that the theme-aware favicon swaps for CSS classes.
const TILE_SENTINEL = '#010203'
const LETTERS_SENTINEL = '#040506'

/**
 * The SVG favicon. It follows the visitor's color scheme, because a browser tab
 * does not know which theme the page uses.
 */
export async function faviconSvg(): Promise<string> {
  const svg = await toSvg(markNode(32, { tile: TILE_SENTINEL, letters: LETTERS_SENTINEL }), 32)
  const { light, dark } = MARK_COLORS
  const style =
    `<style>.t{fill:${light.tile}}.l{fill:${light.letters}}` +
    `@media (prefers-color-scheme:dark){.t{fill:${dark.tile}}.l{fill:${dark.letters}}}</style>`
  return svg
    .replace(/fill="#010203"/g, 'class="t"')
    .replace(/fill="#040506"/g, 'class="l"')
    .replace(/(<svg[^>]*>)/, `$1${style}`)
}
