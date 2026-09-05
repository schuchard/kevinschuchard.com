import { Link } from '@tanstack/react-router'
import type { PostSummary } from '@/server/posts'
import { formatDate } from '@/lib/date'
import { TagPill } from './TagPill'

export function PostList({ posts, showTags = true }: { posts: PostSummary[]; showTags?: boolean }) {
  return (
    <ul className="divide-border divide-y">
      {posts.map((post) => (
        <li key={post.slug} className="py-7">
          <PostRow post={post} showTags={showTags} />
        </li>
      ))}
    </ul>
  )
}

export function PostRow({ post, showTags = true }: { post: PostSummary; showTags?: boolean }) {
  return (
    <article className="grid gap-2 sm:grid-cols-[9rem_1fr] sm:gap-6">
      <div className="text-fg-muted text-sm tabular-nums">
        <time dateTime={post.date}>{formatDate(post.date, { month: 'short' })}</time>
      </div>
      <div className="space-y-2">
        <h3 className="text-xl font-semibold tracking-tight">
          <Link
            to="/blog/$slug"
            params={{ slug: post.slug }}
            className="text-fg hover:text-accent transition-colors"
          >
            {post.title}
          </Link>
        </h3>
        <p className="text-fg-muted leading-relaxed">{post.summary}</p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-fg-muted text-xs">{post.readingTime}</span>
          {showTags && post.tags.map((tag) => <TagPill key={tag} tag={tag} />)}
        </div>
      </div>
    </article>
  )
}

export function PostsByYear({ posts }: { posts: PostSummary[] }) {
  const groups = new Map<string, PostSummary[]>()
  for (const post of posts) {
    const year = post.date.slice(0, 4)
    groups.set(year, [...(groups.get(year) ?? []), post])
  }
  return (
    <div className="space-y-12">
      {[...groups.entries()].map(([year, group]) => (
        <section key={year} aria-labelledby={`year-${year}`}>
          <h2
            id={`year-${year}`}
            className="text-fg-muted border-border border-b pb-2 text-sm font-semibold tracking-widest uppercase"
          >
            {year}
          </h2>
          <PostList posts={group} />
        </section>
      ))}
    </div>
  )
}
