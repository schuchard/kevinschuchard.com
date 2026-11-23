/**
 * The Catalog: the ordered set of Published Posts and their Tags (see GLOSSARY.md).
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

export type CatalogInput<P extends PostDoc> = {
  posts: readonly P[]
  /** Drafts are visible while writing locally and hidden in production. */
  includeDrafts: boolean
}

export function createCatalog<P extends PostDoc>(input: CatalogInput<P>) {
  const published = <D extends Doc>(docs: readonly D[]) =>
    docs.filter((d) => input.includeDrafts || !d.draft).sort((a, b) => b.date.localeCompare(a.date))

  const posts = published(input.posts)

  const tags = (() => {
    const counts = new Map<string, TagCount>()
    for (const doc of posts) {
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
    /** Every Tag on a Published Post, most-used first. */
    tags: () => tags,
    /** The Posts for one Tag slug, or null when no Published Post uses it. */
    tagged: (slug: string) => {
      const known = tags.find((t) => t.slug === slug)
      if (!known) return null
      const hasTag = (doc: Doc) => doc.tags.some((t) => tagSlug(t) === slug)
      return { tag: known.tag, posts: posts.filter(hasTag) }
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
        tags: tags.map((t) => t.slug),
      }
    },
  }
}

export type Catalog<P extends PostDoc> = ReturnType<typeof createCatalog<P>>
