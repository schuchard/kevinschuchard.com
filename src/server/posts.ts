import { createServerFn } from '@tanstack/react-start'
import type { Post } from 'content-collections'
import type { TagCount } from './catalog'
import { catalog } from './content'

export type PostSummary = Pick<Post, 'slug' | 'title' | 'date' | 'summary' | 'tags' | 'readingTime'>

/** Listing pages get summaries, not the full document, to keep the client payload small. */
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

export const listPosts = createServerFn({ method: 'GET' }).handler(async () =>
  catalog.posts().map(summarize)
)

export const getPost = createServerFn({ method: 'GET' })
  .inputValidator((slug: string) => slug)
  .handler(async ({ data: slug }) => catalog.post(slug))

export const listTags = createServerFn({ method: 'GET' }).handler(async (): Promise<TagCount[]> =>
  catalog.tags()
)

/** A Tag with its Posts, or null when nothing Published uses it. Notes are retired. */
export const getTag = createServerFn({ method: 'GET' })
  .inputValidator((slug: string) => slug)
  .handler(async ({ data: slug }) => {
    const result = catalog.tagged(slug)
    return result ? { tag: result.tag, posts: result.posts.map(summarize) } : null
  })
