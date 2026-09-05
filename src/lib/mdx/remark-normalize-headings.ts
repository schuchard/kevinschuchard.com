import type { Root, Heading } from 'mdast'
import { visit } from 'unist-util-visit'

/**
 * The page title is the only h1. If a post body starts its own hierarchy at
 * h1, shift every heading down so the top level becomes h2. Posts that
 * already start at h2 are left alone. `extractToc` applies the same rule.
 */
export function remarkNormalizeHeadings() {
  return (tree: Root) => {
    let min = 6
    visit(tree, 'heading', (node: Heading) => {
      min = Math.min(min, node.depth)
    })
    const shift = min === 1 ? 1 : 0
    if (!shift) return
    visit(tree, 'heading', (node: Heading) => {
      node.depth = Math.min(6, node.depth + shift) as Heading['depth']
    })
  }
}
