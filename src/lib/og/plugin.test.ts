import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { postsNeedingCards, readPosts } from './plugin'
import { cardDate, titleSize } from './card'

function fixtureDir() {
  const dir = mkdtempSync(join(tmpdir(), 'og-'))
  const write = (path: string, frontmatter: string) => {
    mkdirSync(join(dir, path, '..'), { recursive: true })
    writeFileSync(join(dir, path), `---\n${frontmatter}\n---\n\nBody\n`)
  }
  write('2023-06-24-plain.mdx', "title: 'Plain'\ndate: 2023-06-24\ntags: [nx]")
  write('2023-07-01-folder/index.mdx', "title: 'Folder'\ndate: 2023-07-01")
  write('2023-08-01-draft.mdx', "title: 'Draft'\ndate: 2023-08-01\ndraft: true")
  write('2023-09-01-own-image.mdx', "title: 'Own'\ndate: 2023-09-01\nimage: /static/x.png")
  return dir
}

describe('OG cards', () => {
  const posts = readPosts(fixtureDir())
  const slugs = (list: typeof posts) => list.map((p) => p.slug).sort()

  it('reads slugs with the content-collections rule', () => {
    expect(slugs(posts)).toEqual([
      '2023-06-24-plain',
      '2023-07-01-folder',
      '2023-08-01-draft',
      '2023-09-01-own-image',
    ])
    expect(posts.find((p) => p.slug === '2023-06-24-plain')).toMatchObject({
      date: '2023-06-24T00:00:00.000Z',
      tags: ['nx'],
    })
  })

  it('skips Drafts in the build and Posts that set their own image', () => {
    expect(slugs(postsNeedingCards(posts, false))).toEqual([
      '2023-06-24-plain',
      '2023-07-01-folder',
    ])
    expect(slugs(postsNeedingCards(posts, true))).toContain('2023-08-01-draft')
  })

  it('formats the date like the Post page and steps long titles down', () => {
    expect(cardDate('2023-06-04T00:00:00.000Z')).toBe('04 Jun 2023')
    expect(titleSize('Short')).toBeGreaterThan(titleSize('x'.repeat(80)))
  })
})
