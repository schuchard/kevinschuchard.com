import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { MARK_COLORS, faviconSvg, markNode, svgToPng, toSvg, type MarkNode } from './mark.ts'

/**
 * Every static brand file the site ships, generated from the KS mark.
 * Run `pnpm brand` after a change to the mark or the accent color, then commit
 * the files. They are static, so a build does not need to render them.
 *
 * Relative imports only: `scripts/brand.mjs` runs this file with plain Node.
 */
export type BrandFile = { path: string; data: string | Buffer }

const FAVICONS = 'public/static/favicons'
const IMAGES = 'public/static/images'

const markPng = async (size: number, layout?: Parameters<typeof markNode>[2]) =>
  svgToPng(await toSvg(markNode(size, MARK_COLORS.light, layout), size), size)

/**
 * An .ico file that holds PNG images (valid since Windows Vista and in every
 * current browser). Layout: a 6-byte header, a 16-byte entry per image, then
 * the image data.
 */
export function buildIco(images: ReadonlyArray<{ size: number; png: Buffer }>): Buffer {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0) // reserved
  header.writeUInt16LE(1, 2) // type: icon
  header.writeUInt16LE(images.length, 4)
  let offset = 6 + 16 * images.length
  const entries = images.map(({ size, png }) => {
    const e = Buffer.alloc(16)
    e.writeUInt8(size >= 256 ? 0 : size, 0) // width (0 means 256)
    e.writeUInt8(size >= 256 ? 0 : size, 1) // height
    e.writeUInt8(0, 2) // palette size
    e.writeUInt8(0, 3) // reserved
    e.writeUInt16LE(1, 4) // color planes
    e.writeUInt16LE(32, 6) // bits per pixel
    e.writeUInt32LE(png.length, 8)
    e.writeUInt32LE(offset, 12)
    offset += png.length
    return e
  })
  return Buffer.concat([header, ...entries, ...images.map((i) => i.png)])
}

// The light theme tokens from src/styles/app.css, as hex for the renderer.
const page = { bg: '#ffffff', fg: '#0b0b0b', muted: '#585858' }

const h = (type: string, style: Record<string, unknown>, ...children: unknown[]): MarkNode => ({
  type,
  props: { style, children: children.length === 1 ? children[0] : children },
})

/** The link preview for pages without their own image: mark, portrait, name, role. */
function ogDefaultNode(avatar: string): MarkNode {
  const img: MarkNode = {
    type: 'img',
    props: {
      src: avatar,
      width: 300,
      height: 300,
      style: { width: 300, height: 300, filter: 'grayscale(1)' },
    } as MarkNode['props'],
  }
  return h(
    'div',
    {
      width: 1200,
      height: 630,
      display: 'flex',
      flexDirection: 'column',
      // Rules get an explicit width: satori stretches them past the right padding.
      paddingLeft: 72,
      background: page.bg,
      color: page.fg,
      fontFamily: 'Mona Sans',
    },
    h('div', { width: 1056, height: 12, background: page.fg }),
    h(
      'div',
      { display: 'flex', alignItems: 'center', marginTop: 32, fontSize: 26, fontWeight: 700 },
      h('div', { display: 'flex', marginRight: 16 }, markNode(40, MARK_COLORS.light)),
      'kevinschuchard.com'
    ),
    h(
      'div',
      { flexGrow: 1, display: 'flex', alignItems: 'center' },
      img,
      h(
        'div',
        { display: 'flex', flexDirection: 'column', marginLeft: 56 },
        h(
          'div',
          { fontSize: 84, fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1.1 },
          'Kevin Schuchard'
        ),
        h(
          'div',
          { fontSize: 36, color: page.muted, marginTop: 12 },
          'Engineering leader · Web platform architect'
        )
      )
    ),
    h('div', { width: 1056, height: 2, background: page.fg, marginBottom: 56 })
  )
}

export async function brandFiles(root: string): Promise<BrandFile[]> {
  const [png16, png32, png48] = await Promise.all([16, 32, 48].map((s) => markPng(s)))
  const avatar = readFileSync(join(root, IMAGES, 'avatar-640.jpg')).toString('base64')
  const og = await toSvg(ogDefaultNode(`data:image/jpeg;base64,${avatar}`), 1200, 630)
  return [
    { path: `${FAVICONS}/favicon.svg`, data: await faviconSvg() },
    {
      path: `${FAVICONS}/favicon.ico`,
      data: buildIco([
        { size: 16, png: png16 },
        { size: 32, png: png32 },
        { size: 48, png: png48 },
      ]),
    },
    { path: `${FAVICONS}/apple-touch-icon.png`, data: await markPng(180) },
    { path: `${FAVICONS}/icon-192.png`, data: await markPng(192) },
    { path: `${FAVICONS}/icon-512.png`, data: await markPng(512) },
    { path: `${FAVICONS}/icon-maskable-512.png`, data: await markPng(512, 'maskable') },
    { path: `${IMAGES}/logo.png`, data: await markPng(512) },
    { path: `${IMAGES}/og-default.png`, data: svgToPng(og, 1200) },
  ]
}

export async function writeBrandFiles(root: string): Promise<string[]> {
  const files = await brandFiles(root)
  for (const f of files) {
    const out = join(root, f.path)
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, f.data)
  }
  return files.map((f) => f.path)
}
