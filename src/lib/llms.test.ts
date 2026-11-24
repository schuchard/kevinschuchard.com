import { describe, expect, it } from 'vitest'
import type { WorkEntry } from '@content/work'
import { llmsFullTxt, llmsTxt } from './llms'

const posts = [
  {
    slug: '2023-06-24-nx-migration',
    title: 'Nx Commands',
    summary: 'Four flags',
    date: '2023-06-24T00:00:00.000Z',
    updated: null,
    tags: ['nx'],
    body: '# Migrate command\n\nRun it.\n',
  },
]
const work: WorkEntry[] = [
  { title: 'Director of Engineering', org: 'Briebug', from: '2020-10' },
  { title: 'Engineer', org: 'FedEx', client: true, from: '2018-08', until: '2018-10' },
]

describe('llms.txt', () => {
  const text = llmsTxt({ posts, projects: [], talks: [], work })

  it('starts with the name and the summary blockquote', () => {
    expect(text.startsWith('# Kevin Schuchard\n\n> ')).toBe(true)
  })

  it('lists Posts as absolute links with their summary and date', () => {
    expect(text).toContain(
      '- [Nx Commands](https://www.kevinschuchard.com/blog/2023-06-24-nx-migration): Four flags (2023-06-24)'
    )
  })

  it('makes a Project on this site an absolute link', () => {
    const project = {
      title: 'Snow Line',
      description: 'A game',
      href: '/play-snowline',
      tech: [],
      created: '2026-11',
    }
    expect(llmsTxt({ posts, projects: [project], talks: [], work })).toContain(
      '- [Snow Line](https://www.kevinschuchard.com/play-snowline): A game'
    )
  })

  it('shows one year for a role that started and ended in the same year', () => {
    expect(text).toContain('- Engineer, FedEx (Briebug client), 2018')
    expect(text).toContain('- Director of Engineering, Briebug, 2020–present')
  })
})

describe('llms-full.txt', () => {
  it('includes each Post body with its URL and metadata', () => {
    const text = llmsFullTxt({ posts, work })
    expect(text).toContain('URL: https://www.kevinschuchard.com/blog/2023-06-24-nx-migration')
    expect(text).toContain('Tags: nx')
    expect(text).toContain('# Migrate command\n\nRun it.')
  })
})
