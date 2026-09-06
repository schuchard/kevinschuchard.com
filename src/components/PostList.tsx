import { Link } from '@tanstack/react-router'
import type { PostSummary } from '@/server/posts'
import { formatDate } from '@/lib/date'
import { TagPill } from './TagPill'

export function PostList({ posts, showTags = true }: { posts: PostSummary[]; showTags?: boolean }) {
  return (
    <ul className="divide-y divide-border">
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
      <div className="text-sm text-fg-muted tabular-nums">
        <time dateTime={post.date}>{formatDate(post.date, { month: 'short' })}</time>
      </div>
      <div className="space-y-2">
        <h3 className="text-xl font-semibold tracking-tight">
          <Link
            to="/blog/$slug"
            params={{ slug: post.slug }}
            className="text-fg transition-colors hover:text-accent"
          >
            {post.title}
          </Link>
        </h3>
        <p className="leading-relaxed text-fg-muted">{post.summary}</p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-fg-muted">{post.readingTime}</span>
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
            className="border-b border-border pb-2 text-sm font-semibold tracking-widest text-fg-muted uppercase"
          >
            {year}
          </h2>
          <PostList posts={group} />
        </section>
      ))}
    </div>
  )
}
