import { describe, expect, it } from 'vitest'
import { createCatalog } from './catalog'

type FixturePost = {
  slug: string
  title: string
  date: string
  updated: string | null
  tags: string[]
  draft: boolean
}

type FixtureNote = {
  slug: string
  title: string
  date: string
  tags: string[]
  draft: boolean
}

function post(slug: string, date: string, extra: Partial<FixturePost> = {}): FixturePost {
  return { slug, title: slug, date, updated: null, tags: [], draft: false, ...extra }
}

function note(slug: string, date: string, extra: Partial<FixtureNote> = {}): FixtureNote {
  return { slug, title: slug, date, tags: [], draft: false, ...extra }
}

const slugs = (docs: Array<{ slug: string }>) => docs.map((d) => d.slug)

describe('Catalog', () => {
  it('lists published Posts newest first and leaves Drafts out', () => {
    const catalog = createCatalog({
      posts: [
        post('middle', '2020-01-01T00:00:00.000Z'),
        post('draft', '2024-01-01T00:00:00.000Z', { draft: true }),
        post('newest', '2023-01-01T00:00:00.000Z'),
        post('oldest', '2019-01-01T00:00:00.000Z'),
      ],
      notes: [],
      includeDrafts: false,
    })

    expect(slugs(catalog.posts())).toEqual(['newest', 'middle', 'oldest'])
  })

  it('includes Drafts when asked to, in date order', () => {
    const catalog = createCatalog({
      posts: [
        post('published', '2020-01-01T00:00:00.000Z'),
        post('draft', '2024-01-01T00:00:00.000Z', { draft: true }),
      ],
      notes: [note('draft-note', '2024-02-01T00:00:00.000Z', { draft: true })],
      includeDrafts: true,
    })

    expect(slugs(catalog.posts())).toEqual(['draft', 'published'])
    expect(slugs(catalog.notes())).toEqual(['draft-note'])
  })

  describe('a Post with its neighbours', () => {
    const catalog = createCatalog({
      posts: [
        post('2019-first', '2019-01-01T00:00:00.000Z'),
        post('2020-second', '2020-01-01T00:00:00.000Z'),
        post('2021-third', '2021-01-01T00:00:00.000Z'),
        post('2022-hidden-draft', '2022-01-01T00:00:00.000Z', { draft: true }),
      ],
      notes: [],
      includeDrafts: false,
    })

    it('links a middle Post to the newer and older Post', () => {
      expect(catalog.post('2020-second')).toMatchObject({
        post: { slug: '2020-second' },
        newer: { slug: '2021-third', title: '2021-third' },
        older: { slug: '2019-first', title: '2019-first' },
      })
    })

    it('has no newer link on the newest Published Post, even when a newer Draft exists', () => {
      expect(catalog.post('2021-third')).toMatchObject({
        newer: null,
        older: { slug: '2020-second' },
      })
    })

    it('has no older link on the oldest Post', () => {
      expect(catalog.post('2019-first')).toMatchObject({
        newer: { slug: '2020-second' },
        older: null,
      })
    })

    it('finds nothing for an unknown slug or a hidden Draft', () => {
      expect(catalog.post('no-such-post')).toBeNull()
      expect(catalog.post('2022-hidden-draft')).toBeNull()
    })
  })

  it('finds a Published Note by slug, but not a hidden Draft', () => {
    const catalog = createCatalog({
      posts: [],
      notes: [
        note('a-note', '2025-01-01T00:00:00.000Z'),
        note('draft-note', '2025-02-01T00:00:00.000Z', { draft: true }),
      ],
      includeDrafts: false,
    })

    expect(catalog.note('a-note')).toMatchObject({ slug: 'a-note' })
    expect(catalog.note('draft-note')).toBeNull()
    expect(catalog.note('no-such-note')).toBeNull()
  })

  describe('Tags', () => {
    const catalog = createCatalog({
      posts: [
        post('2021-p1', '2021-01-01T00:00:00.000Z', { tags: ['testing', 'ci/cd'] }),
        post('2023-p3', '2023-01-01T00:00:00.000Z', { tags: ['Angular', 'nx'] }),
        post('2022-p2', '2022-01-01T00:00:00.000Z', { tags: ['angular', 'testing'] }),
        post('2024-draft', '2024-01-01T00:00:00.000Z', { tags: ['secret'], draft: true }),
      ],
      notes: [],
      includeDrafts: false,
    })

    it('merges labels with the same slug, most-used first, then by name', () => {
      expect(catalog.tags()).toEqual([
        { tag: 'Angular', slug: 'angular', count: 2 },
        { tag: 'testing', slug: 'testing', count: 2 },
        { tag: 'ci/cd', slug: 'cicd', count: 1 },
        { tag: 'nx', slug: 'nx', count: 1 },
      ])
    })

    it('lists the Posts for a Tag slug under its display name, newest first', () => {
      const result = catalog.tagged('angular')
      expect(result?.tag).toBe('Angular')
      expect(slugs(result?.posts ?? [])).toEqual(['2023-p3', '2022-p2'])
    })

    it('finds nothing for an unknown Tag or a Tag used only by a hidden Draft', () => {
      expect(catalog.tagged('no-such-tag')).toBeNull()
      expect(catalog.tagged('secret')).toBeNull()
    })
  })

  describe('Tags shared by Posts and Notes', () => {
    const catalog = createCatalog({
      posts: [post('2023-post', '2023-01-01T00:00:00.000Z', { tags: ['Nx', 'angular'] })],
      notes: [
        note('2025-note', '2025-01-01T00:00:00.000Z', { tags: ['meta', 'nx'] }),
        note('2025-draft-note', '2025-02-01T00:00:00.000Z', { tags: ['secret'], draft: true }),
      ],
      includeDrafts: false,
    })

    it('counts Tags on Published Notes, including Tags no Post uses', () => {
      expect(catalog.tags()).toEqual([
        { tag: 'Nx', slug: 'nx', count: 2 },
        { tag: 'angular', slug: 'angular', count: 1 },
        { tag: 'meta', slug: 'meta', count: 1 },
      ])
    })

    it('lists the Posts and the Notes for a Tag', () => {
      const nx = catalog.tagged('nx')
      expect(nx?.tag).toBe('Nx')
      expect(slugs(nx?.posts ?? [])).toEqual(['2023-post'])
      expect(slugs(nx?.notes ?? [])).toEqual(['2025-note'])
    })

    it('finds a Tag that only a Note uses', () => {
      const meta = catalog.tagged('meta')
      expect(meta?.posts).toEqual([])
      expect(slugs(meta?.notes ?? [])).toEqual(['2025-note'])
    })
  })

  it('gives the sitemap every Published Post, Note, and Tag with last-modified dates', () => {
    const catalog = createCatalog({
      posts: [
        post('2020-revised', '2020-01-01T00:00:00.000Z', {
          updated: '2023-06-01T00:00:00.000Z',
          tags: ['x'],
        }),
        post('2021-plain', '2021-01-01T00:00:00.000Z', { tags: ['y', 'x'] }),
        post('2024-draft', '2024-01-01T00:00:00.000Z', { tags: ['secret'], draft: true }),
      ],
      notes: [
        note('2022-note', '2022-01-01T00:00:00.000Z'),
        note('2025-draft-note', '2025-01-01T00:00:00.000Z', { draft: true }),
      ],
      includeDrafts: false,
    })

    expect(catalog.sitemap()).toEqual({
      lastUpdated: '2023-06-01T00:00:00.000Z',
      posts: [
        { slug: '2021-plain', lastmod: '2021-01-01T00:00:00.000Z' },
        { slug: '2020-revised', lastmod: '2023-06-01T00:00:00.000Z' },
      ],
      notes: [{ slug: '2022-note', lastmod: '2022-01-01T00:00:00.000Z' }],
      tags: ['x', 'y'],
    })
  })
})
