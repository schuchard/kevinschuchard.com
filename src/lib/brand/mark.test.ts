import { describe, expect, it } from 'vitest'
import { MARK_COLORS, faviconSvg, markNode, svgToPng, toSvg } from './mark'
import { buildIco } from './assets'

/** The bounding box of every glyph path in a satori SVG. */
function glyphBox(svg: string) {
  const points = [...svg.matchAll(/<path[^>]*d="([^"]+)"/g)].flatMap((m) =>
    [...m[1].matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((p) => [Number(p[1]), Number(p[2])])
  )
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
  }
}

describe('markNode', () => {
  it('sets the letters in the lower-right corner, inside the tile', async () => {
    const box = glyphBox(await toSvg(markNode(512, MARK_COLORS.light), 512))
    expect(box.right).toBeLessThan(512)
    expect(box.bottom).toBeLessThan(512)
    expect(box.right).toBeGreaterThan(512 * 0.9)
    expect(box.bottom).toBeGreaterThan(512 * 0.9)
    expect(box.top).toBeGreaterThan(512 * 0.4)
  })

  it('keeps the maskable letters inside the circular safe zone (radius 0.4)', async () => {
    const box = glyphBox(await toSvg(markNode(512, MARK_COLORS.light, 'maskable'), 512))
    const corners = [
      [box.left, box.top],
      [box.right, box.top],
      [box.left, box.bottom],
      [box.right, box.bottom],
    ]
    for (const [x, y] of corners) {
      expect(Math.hypot(x - 256, y - 256)).toBeLessThanOrEqual(512 * 0.4)
    }
  })
})

describe('faviconSvg', () => {
  it('follows the color scheme and needs no font', async () => {
    const svg = await faviconSvg()
    expect(svg).toContain('prefers-color-scheme:dark')
    expect(svg).toContain(MARK_COLORS.dark.tile)
    expect(svg).not.toContain('#010203')
    expect(svg).not.toContain('#040506')
    expect(svg).not.toContain('<text')
  })
})

describe('svgToPng', () => {
  it('does not load the system fonts, which are slow to read', () => {
    const svg = (body: string) =>
      `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64">${body}</svg>`
    const text = svg('<text x="4" y="40" font-size="32" font-family="Arial">A</text>')
    // Without a font, resvg cannot draw text, so the image stays empty.
    expect(svgToPng(text, 64).equals(svgToPng(svg(''), 64))).toBe(true)
  })
})

describe('buildIco', () => {
  it('writes a header, one entry per image, then the image data', () => {
    const a = Buffer.from('aaaa')
    const b = Buffer.from('bbbbbb')
    const ico = buildIco([
      { size: 16, png: a },
      { size: 256, png: b },
    ])
    expect(ico.readUInt16LE(2)).toBe(1)
    expect(ico.readUInt16LE(4)).toBe(2)
    expect(ico.readUInt8(6)).toBe(16)
    expect(ico.readUInt8(6 + 16)).toBe(0) // 256 is stored as 0
    const firstOffset = ico.readUInt32LE(6 + 12)
    expect(firstOffset).toBe(6 + 32)
    expect(ico.subarray(firstOffset, firstOffset + 4)).toEqual(a)
    expect(ico.readUInt32LE(6 + 16 + 12)).toBe(firstOffset + a.length)
    expect(ico.length).toBe(6 + 32 + a.length + b.length)
  })
})
