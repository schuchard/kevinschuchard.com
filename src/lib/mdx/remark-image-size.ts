import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import type { Root, Image } from 'mdast'
import { visit } from 'unist-util-visit'
import { imageSize } from 'image-size'

/**
 * Adds intrinsic width/height to images that live in `public/` so the
 * browser can reserve space and avoid layout shift.
 */
export function remarkImageSize(options: { publicDir?: string } = {}) {
  const publicDir = options.publicDir ?? join(process.cwd(), 'public')
  return (tree: Root) => {
    visit(tree, 'image', (node: Image) => {
      if (!node.url.startsWith('/')) return
      const file = join(publicDir, node.url)
      if (!existsSync(file)) return
      try {
        const { width, height } = imageSize(readFileSync(file))
        const data = (node.data ??= {}) as { hProperties?: Record<string, unknown> }
        data.hProperties = { ...data.hProperties, width, height }
      } catch {
        /* unreadable image, leave it alone */
      }
    })
  }
}
