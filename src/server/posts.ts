import { createServerFn } from '@tanstack/react-start'
import { allPosts, type Post } from 'content-collections'
import { tagSlug } from '@/lib/tags'

export type PostSummary = Pick<Post, 'slug' | 'title' | 'date' | 'summary' | 'tags' | 'readingTime'>
export interface PostNeighbor {
  slug: string
  title: string
}
export interface TagCount {
  tag: string
  slug: string
  count: number
}

const showDrafts = !import.meta.env.PROD

function published(): Post[] {
  return allPosts.filter((p) => showDrafts || !p.draft).sort((a, b) => b.date.localeCompare(a.date))
}

function summarize(p: Post): PostSummary {
  return {
    slug: p.slug,
    title: p.title,
    date: p.date,
    summary: p.summary,
    tags: p.tags,
    readingTime: p.readingTime,
  }
}

function neighbor(p: Post | undefined): PostNeighbor | null {
  return p ? { slug: p.slug, title: p.title } : null
}

export const listPosts = createServerFn({ method: 'GET' }).handler(async () =>
  published().map(summarize)
)

export const getPost = createServerFn({ method: 'GET' })
  .inputValidator((slug: string) => slug)
  .handler(async ({ data: slug }) => {
    const posts = published()
    const index = posts.findIndex((p) => p.slug === slug)
    if (index === -1) return null
    return {
      post: posts[index],
      // posts are newest-first, so "next" is the newer one
      newer: neighbor(posts[index - 1]),
      older: neighbor(posts[index + 1]),
    }
  })

export const listTags = createServerFn({ method: 'GET' }).handler(async (): Promise<TagCount[]> => {
  const counts = new Map<string, TagCount>()
  for (const post of published()) {
    for (const tag of post.tags) {
      const s = tagSlug(tag)
      const existing = counts.get(s)
      if (existing) existing.count += 1
      else counts.set(s, { tag, slug: s, count: 1 })
    }
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
})

export const listPostsByTag = createServerFn({ method: 'GET' })
  .inputValidator((slug: string) => slug)
  .handler(async ({ data: slug }) => {
    const posts = published().filter((p) => p.tags.some((t) => tagSlug(t) === slug))
    if (posts.length === 0) return null
    const tag = posts[0].tags.find((t) => tagSlug(t) === slug) ?? slug
    return { tag, posts: posts.map(summarize) }
  })
