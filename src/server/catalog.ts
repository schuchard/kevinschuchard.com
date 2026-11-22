/**
 * The Catalog: the ordered set of Published Posts and Notes (see GLOSSARY.md).
 *
 * Built from plain arrays so it can be tested without the generated
 * collection. `src/server/content.ts` creates the real one. Server-only:
 * never import it from a component or route module body.
 */
import { tagSlug } from '@/lib/tags'

type Doc = {
  slug: string
  date: string
  draft: boolean
  tags: readonly string[]
}

type PostDoc = Doc & { title: string; updated: string | null }

export type Neighbour = { slug: string; title: string }

export type TagCount = { tag: string; slug: string; count: number }

export type SitemapEntry = { slug: string; lastmod: string }

export type CatalogInput<P extends PostDoc, N extends Doc> = {
  posts: readonly P[]
  notes: readonly N[]
  /** Drafts are visible while writing locally and hidden in production. */
  includeDrafts: boolean
}

export function createCatalog<P extends PostDoc, N extends Doc>(input: CatalogInput<P, N>) {
  const published = <D extends Doc>(docs: readonly D[]) =>
    docs.filter((d) => input.includeDrafts || !d.draft).sort((a, b) => b.date.localeCompare(a.date))

  const posts = published(input.posts)
  const notes = published(input.notes)

  const tags = (() => {
    const counts = new Map<string, TagCount>()
    for (const doc of [...posts, ...notes]) {
      for (const tag of doc.tags) {
        const slug = tagSlug(tag)
        const existing = counts.get(slug)
        if (existing) existing.count += 1
        else counts.set(slug, { tag, slug, count: 1 })
      }
    }
    return [...counts.values()].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
  })()

  const neighbour = (p: P | undefined): Neighbour | null =>
    p ? { slug: p.slug, title: p.title } : null

  return {
    /** Published Posts, newest first. */
    posts: () => posts,
    /** A Post with links to the Posts on each side, or null when it is not Published. */
    post: (slug: string) => {
      const index = posts.findIndex((p) => p.slug === slug)
      if (index === -1) return null
      return {
        post: posts[index],
        // Posts are newest first, so the newer one comes before.
        newer: neighbour(posts[index - 1]),
        older: neighbour(posts[index + 1]),
      }
    },
    /** Published Notes, newest first. */
    notes: () => notes,
    note: (slug: string) => notes.find((n) => n.slug === slug) ?? null,
    /** Every Tag on a Published Post or Note, most-used first. */
    tags: () => tags,
    /** The Posts and Notes for one Tag slug, or null when nothing Published uses it. */
    tagged: (slug: string) => {
      const known = tags.find((t) => t.slug === slug)
      if (!known) return null
      const hasTag = (doc: Doc) => doc.tags.some((t) => tagSlug(t) === slug)
      return { tag: known.tag, posts: posts.filter(hasTag), notes: notes.filter(hasTag) }
    },
    /** Slugs and last-modified dates. The sitemap route builds the URLs. */
    sitemap: () => {
      const postEntries: SitemapEntry[] = posts.map((p) => ({
        slug: p.slug,
        lastmod: p.updated ?? p.date,
      }))
      return {
        /** The latest change to any Published Post. */
        lastUpdated: postEntries
          .map((e) => e.lastmod)
          .sort()
          .at(-1),
        posts: postEntries,
        notes: notes.map((n): SitemapEntry => ({ slug: n.slug, lastmod: n.date })),
        tags: tags.map((t) => t.slug),
      }
    },
  }
}

export type Catalog<P extends PostDoc, N extends Doc> = ReturnType<typeof createCatalog<P, N>>
