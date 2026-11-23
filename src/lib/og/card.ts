import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import satori from 'satori'
import { Resvg } from '@resvg/resvg-js'

/**
 * The share card for a Post: 1200×630 PNG in the site's style (white page, heavy
 * top rule, accent square, bold tight title). Rendered at build time by the Vite
 * plugin in `./plugin.ts`, so no image service runs in production.
 *
 * Relative imports only: `vite.config.ts` loads this file, and the config loader
 * does not resolve the `@/` aliases.
 */
export type CardInput = { title: string; date: string; tags: readonly string[] }

export const CARD_SIZE = { width: 1200, height: 630 } as const

// The light theme tokens from src/styles/app.css, as hex for the renderer.
const colors = {
  bg: '#ffffff',
  fg: '#0b0b0b',
  muted: '#585858',
  border: '#cacaca',
  accent: '#416593',
}

const require = createRequire(import.meta.url)
const font = (weight: 400 | 700) =>
  readFileSync(require.resolve(`@fontsource/mona-sans/files/mona-sans-latin-${weight}-normal.woff`))

let fonts: Array<{ name: string; data: Buffer; weight: 400 | 700; style: 'normal' }> | undefined
const loadFonts = () =>
  (fonts ??= [
    { name: 'Mona Sans', data: font(400), weight: 400, style: 'normal' },
    { name: 'Mona Sans', data: font(700), weight: 700, style: 'normal' },
  ])

/** 24 Jun 2023, as on the Post page. */
export function cardDate(iso: string) {
  const d = new Date(iso)
  const month = d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })
  return `${String(d.getUTCDate()).padStart(2, '0')} ${month} ${d.getUTCFullYear()}`
}

/** Long titles step down so they stay within three lines. */
export function titleSize(title: string) {
  if (title.length <= 32) return 84
  if (title.length <= 60) return 72
  return 60
}

type Node = { type: string; props: { style?: Record<string, unknown>; children?: unknown } }
const h = (type: string, style: Record<string, unknown>, ...children: unknown[]): Node => ({
  type,
  props: { style, children: children.length === 1 ? children[0] : children },
})

function card({ title, date, tags }: CardInput): Node {
  const meta = [cardDate(date), ...tags.slice(0, 3)].join('  ·  ')
  // The frame holds the top rule; the inner box holds the padding. One box with both
  // overflows in satori.
  const frame = {
    width: CARD_SIZE.width,
    height: CARD_SIZE.height,
    display: 'flex',
    flexDirection: 'column',
    background: colors.bg,
    color: colors.fg,
    fontFamily: 'Mona Sans',
  }
  return h('div', frame, h('div', { height: 14, background: colors.fg }), content(title, meta))
}

function content(title: string, meta: string): Node {
  return h(
    'div',
    {
      flexGrow: 1,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '40px 72px 52px',
    },
    h(
      'div',
      { display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 30 },
      h(
        'div',
        { display: 'flex', alignItems: 'center', fontWeight: 700 },
        h('div', { width: 22, height: 22, background: colors.accent, marginRight: 16 }),
        'Kevin Schuchard'
      ),
      h('div', { color: colors.muted }, 'Writing')
    ),
    h(
      'div',
      {
        display: 'flex',
        fontSize: titleSize(title),
        fontWeight: 700,
        lineHeight: 1.02,
        letterSpacing: '-0.04em',
        maxWidth: 1000,
      },
      title
    ),
    h(
      'div',
      {
        display: 'flex',
        justifyContent: 'space-between',
        borderTop: `2px solid ${colors.fg}`,
        paddingTop: 20,
        fontSize: 28,
        color: colors.muted,
      },
      h('div', { display: 'flex' }, meta),
      h('div', { display: 'flex' }, 'kevinschuchard.com')
    )
  )
}

export async function renderCard(input: CardInput): Promise<Buffer> {
  // satori types its input as a ReactNode; the plain element tree is what it reads.
  const svg = await satori(card(input) as unknown as Parameters<typeof satori>[0], {
    ...CARD_SIZE,
    fonts: loadFonts(),
  })
  return new Resvg(svg, { fitTo: { mode: 'width', value: CARD_SIZE.width } }).render().asPng()
}
