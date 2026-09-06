import GithubSlugger from 'github-slugger'

export type TocEntry = {
  depth: 2 | 3
  text: string
  id: string
}

type RawHeading = {
  depth: number
  text: string
}

function headings(markdown: string): RawHeading[] {
  const out: RawHeading[] = []
  let inFence = false
  for (const raw of markdown.split('\n')) {
    const line = raw.trimEnd()
    if (/^(```|~~~)/.test(line)) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    const m = /^(#{1,6})\s+(.+?)\s*#*$/.exec(line)
    if (!m) continue
    const text = m[2]
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/[*_]/g, '')
      .trim()
    out.push({ depth: m[1].length, text })
  }
  return out
}

/**
 * Extracts h2/h3 headings from raw markdown, skipping fenced code blocks.
 * Mirrors `remarkNormalizeHeadings` (a body that starts at h1 is shifted
 * down one level) and rehype-slug (github-slugger ids).
 */
export function extractToc(markdown: string): TocEntry[] {
  const all = headings(markdown)
  const shift = all.some((h) => h.depth === 1) ? 1 : 0
  const slugger = new GithubSlugger()
  const toc: TocEntry[] = []
  for (const h of all) {
    const depth = h.depth + shift
    const id = slugger.slug(h.text)
    if (depth === 2 || depth === 3) toc.push({ depth, text: h.text, id })
  }
  return toc
}
