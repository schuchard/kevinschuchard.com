// The skier for the hint on the page: drawn once into a small canvas when the
// pointer reaches the rule or the photo. Loads on its own, before the game.
import { drawSkierPreview } from './draw'
import { readPalette } from './palette'

/**
 * Draws the skier to fill `canvas` in one muted ink, the colour of the hint
 * beside it: on the page it is a quiet mark, not a mascot. The theme's muted
 * colour, so it follows light and dark.
 */
export function drawPreview(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(width * dpr)
  canvas.height = Math.round(height * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)
  const { muted, bg } = readPalette()
  drawSkierPreview(ctx, width, height, { fg: muted, muted, accent: muted, bg })
}
