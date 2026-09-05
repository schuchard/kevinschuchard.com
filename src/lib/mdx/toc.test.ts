import { describe, expect, it } from 'vitest'
import { extractToc } from './toc'

describe('extractToc', () => {
  it('collects h2 and h3 headings with github-style ids', () => {
    const md = ['## Getting `started`', 'text', '### Sub Step', '#### too deep'].join('\n')
    expect(extractToc(md)).toEqual([
      { depth: 2, text: 'Getting started', id: 'getting-started' },
      { depth: 3, text: 'Sub Step', id: 'sub-step' },
    ])
  })

  it('shifts a body that starts at h1 down one level', () => {
    const md = ['# Top', '## Second', '### Third'].join('\n')
    expect(extractToc(md)).toEqual([
      { depth: 2, text: 'Top', id: 'top' },
      { depth: 3, text: 'Second', id: 'second' },
    ])
  })

  it('ignores headings inside fenced code blocks', () => {
    const md = ['## Real', '```bash', '## not a heading', '```', '## Also real'].join('\n')
    expect(extractToc(md).map((t) => t.text)).toEqual(['Real', 'Also real'])
  })

  it('de-duplicates ids like rehype-slug does', () => {
    const md = ['## Same', '## Same'].join('\n')
    expect(extractToc(md).map((t) => t.id)).toEqual(['same', 'same-1'])
  })
})
