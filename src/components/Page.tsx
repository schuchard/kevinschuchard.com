// The frame of every page but home and a post: a small page title, then sections
// with the label in the left column (the rail) and rows in the body.
import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import type { PostSummary } from '@/server/posts'
import { shortDate } from '@/lib/date'

export function PageHead({ title, intro }: { title: string; intro?: ReactNode }) {
  return (
    <header className="sg-grid sg-page-head">
      <h1>{title}</h1>
      {intro && <p className="sg-intro">{intro}</p>}
    </header>
  )
}

/** One black rule, the label in the rail, the content in the body. */
export function Section({
  id,
  title,
  note,
  rail,
  children,
}: {
  id: string
  title: string
  note?: ReactNode
  /** More in the rail under the label, such as a list of links. */
  rail?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="sg-grid sg-section rc-section" aria-labelledby={id}>
      <div className="sg-label">
        <h2 id={id}>{title}</h2>
        {note && <p>{note}</p>}
        {rail}
      </div>
      {children}
    </section>
  )
}

export function plural(n: number, noun: string) {
  return `${n} ${noun}${n === 1 ? '' : 's'}`
}

/** Posts as rows: date, title and summary, reading time. */
export function PostRows({ posts }: { posts: PostSummary[] }) {
  return (
    <ol className="sg-rows rc-list">
      {posts.map((post) => (
        <li key={post.slug}>
          <time dateTime={post.date}>{shortDate(post.date)}</time>
          <div>
            <h3>
              <Link to="/blog/$slug" params={{ slug: post.slug }}>
                {post.title}
              </Link>
            </h3>
            {post.summary && <p className="rc-clamp">{post.summary}</p>}
          </div>
          <span className="sg-meta rc-kind">{post.readingTime.replace(' read', '')}</span>
        </li>
      ))}
    </ol>
  )
}
