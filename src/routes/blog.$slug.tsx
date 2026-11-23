import { useEffect, useState } from 'react'
import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { MDXContent } from '@content-collections/mdx/react'
import { site } from '@content/site'
import { getPost, type PostPage } from '@/server/posts'
import { Comments, commentsEnabled } from '@/components/Comments'
import { ExternalLink } from '@/components/ExternalLink'
import { mdxComponents } from '@/components/mdx'
import { shortDate } from '@/lib/date'
import type { TocEntry } from '@/lib/mdx/toc'
import { monoFontPreload } from '@/lib/fonts'
import { postImage, seo } from '@/lib/seo'
import { blogPostingLd, breadcrumbLd } from '@/lib/structured-data'
import { tagSlug } from '@/lib/tags'

export const Route = createFileRoute('/blog/$slug')({
  loader: async ({ params }) => {
    const result = await getPost({ data: params.slug })
    if (!result) throw notFound()
    return result
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {}
    const { post } = loaderData
    const image = postImage(post)
    const head = seo({
      title: post.title,
      description: post.summary,
      path: `/blog/${post.slug}`,
      image,
      type: 'article',
      publishedTime: post.date,
      modifiedTime: post.updated ?? undefined,
      tags: post.tags,
      canonicalUrl: post.canonicalUrl ?? undefined,
      jsonLd: [
        blogPostingLd({ ...post, image }),
        breadcrumbLd([
          { name: 'Home', path: '/' },
          { name: 'Writing', path: '/blog' },
          { name: post.title, path: `/blog/${post.slug}` },
        ]),
      ],
    })
    // Posts show code, so the mono font is preloaded here too.
    return { ...head, links: [...head.links, monoFontPreload] }
  },
  component: PostPage,
})

function PostPage() {
  const { post, newer, older } = Route.useLoaderData()
  return <PostArticle post={post} newer={newer} older={older} />
}

// The 12-column grid of the site: the left three columns hold the meta, then the
// contents, and the body starts at column 4. Text keeps the reading width; code
// and images use all nine body columns.
type Neighbour = { slug: string; title: string } | null

function Contents({ entries }: { entries: TocEntry[] }) {
  const [active, setActive] = useState<string | null>(null)

  useEffect(() => {
    const headings = entries
      .map((e) => document.getElementById(e.id))
      .filter((el): el is HTMLElement => el !== null)
    if (headings.length === 0) return
    // The current section is the last heading above the top quarter of the viewport.
    const onScroll = () => {
      const line = window.innerHeight * 0.25
      const passed = headings.filter((h) => h.getBoundingClientRect().top <= line)
      setActive(passed.length ? passed[passed.length - 1].id : null)
    }
    const first = requestAnimationFrame(onScroll)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(first)
      window.removeEventListener('scroll', onScroll)
    }
  }, [entries])

  if (entries.length < 2) return null
  return (
    <nav aria-label="Table of contents" className="sp-toc">
      <h2>Contents</h2>
      <ol>
        {entries.map((e) => (
          <li key={e.id} className={e.depth === 3 ? 'sp-toc-sub' : undefined}>
            <a href={`#${e.id}`} aria-current={active === e.id ? 'location' : undefined}>
              {e.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}

function PostArticle({
  post,
  newer,
  older,
}: {
  post: PostPage
  newer: Neighbour
  older: Neighbour
}) {
  const editUrl = `${site.repo}/blob/main/content/blog/${post.slug}.mdx`
  const shareUrl = `https://x.com/intent/tweet?url=${encodeURIComponent(`${site.url}/blog/${post.slug}`)}&text=${encodeURIComponent(post.title)}&via=${site.social.twitterHandle.slice(1)}`

  return (
    <main id="main" className="sg-wrap">
      <article>
        <header className="sg-grid sp-head">
          <p className="sp-crumb">
            <Link to="/blog">Writing</Link>
            <span aria-hidden="true">/</span>
            <time dateTime={post.date}>{shortDate(post.date)}</time>
          </p>
          <h1>{post.title}</h1>
          <dl className="sp-meta">
            <div>
              <dt>Published</dt>
              <dd>
                <time dateTime={post.date}>{shortDate(post.date)}</time>
              </dd>
            </div>
            {post.updated && (
              <div>
                <dt>Updated</dt>
                <dd>
                  <time dateTime={post.updated}>{shortDate(post.updated)}</time>
                </dd>
              </div>
            )}
            <div>
              <dt>Reading time</dt>
              <dd>{post.readingTime.replace(' read', '')}</dd>
            </div>
            {post.tags.length > 0 && (
              <div>
                <dt>Tags</dt>
                <dd>
                  <ul className="sg-tags">
                    {post.tags.map((tag) => (
                      <li key={tag}>
                        <Link to="/tags/$tag" params={{ tag: tagSlug(tag) }}>
                          {tag}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            )}
          </dl>
          <p className="sg-intro sp-summary">{post.summary}</p>
        </header>

        <div className="sg-grid sp-main">
          <aside className="sp-aside">
            <Contents entries={post.toc} />
          </aside>
          <div className="sp-body">
            <MDXContent code={post.mdx} components={mdxComponents} />
            <p className="sp-end">
              <ExternalLink href={editUrl}>Edit on GitHub</ExternalLink>
              <ExternalLink href={shareUrl}>Share on X</ExternalLink>
            </p>
          </div>
        </div>
      </article>

      {(newer || older) && (
        <nav className="sg-grid sg-section" aria-labelledby="sp-more">
          <div className="sg-label">
            <h2 id="sp-more">More writing</h2>
            <Link to="/blog">All posts</Link>
          </div>
          <ol className="sg-rows rc-list">
            {newer && (
              <li>
                <span className="sg-meta">Newer</span>
                <div>
                  <h3>
                    <Link to="/blog/$slug" params={{ slug: newer.slug }}>
                      {newer.title}
                    </Link>
                  </h3>
                </div>
              </li>
            )}
            {older && (
              <li>
                <span className="sg-meta">Older</span>
                <div>
                  <h3>
                    <Link to="/blog/$slug" params={{ slug: older.slug }}>
                      {older.title}
                    </Link>
                  </h3>
                </div>
              </li>
            )}
          </ol>
        </nav>
      )}

      {commentsEnabled && (
        <section className="sg-grid sg-section" aria-labelledby="sp-comments">
          <div className="sg-label">
            <h2 id="sp-comments">Comments</h2>
          </div>
          <div className="sp-comments">
            <Comments />
          </div>
        </section>
      )}
    </main>
  )
}
