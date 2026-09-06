import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { MDXContent } from '@content-collections/mdx/react'
import { getPost } from '@/server/posts'
import { mdxComponents } from '@/components/mdx'
import { TagPill } from '@/components/TagPill'
import { Toc } from '@/components/Toc'
import { Newsletter } from '@/components/Newsletter'
import { Comments } from '@/components/Comments'
import { ExternalLink } from '@/components/ExternalLink'
import { formatDate } from '@/lib/date'
import { seo } from '@/lib/seo'
import { site } from '@content/site'

export const Route = createFileRoute('/blog/$slug')({
  loader: async ({ params }) => {
    const result = await getPost({ data: params.slug })
    if (!result) throw notFound()
    return result
  },
  head: ({ loaderData }) =>
    loaderData
      ? seo({
          title: loaderData.post.title,
          description: loaderData.post.summary,
          path: `/blog/${loaderData.post.slug}`,
          image: loaderData.post.image ?? undefined,
          type: 'article',
          publishedTime: loaderData.post.date,
          modifiedTime: loaderData.post.updated ?? undefined,
          canonicalUrl: loaderData.post.canonicalUrl ?? undefined,
        })
      : {},
  component: PostPage,
})

function PostPage() {
  const { post, newer, older } = Route.useLoaderData()
  const editUrl = `${site.repo}/blob/main/content/blog/${post.slug}.mdx`

  return (
    <main id="main" className="container-wide py-8">
      <article>
        <header className="mb-10 max-w-3xl">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-fg-muted">
            <time dateTime={post.date}>{formatDate(post.date)}</time>
            <span aria-hidden="true">·</span>
            <span>{post.readingTime}</span>
            {post.updated && (
              <>
                <span aria-hidden="true">·</span>
                <span>Updated {formatDate(post.updated)}</span>
              </>
            )}
          </div>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-balance sm:text-5xl">
            {post.title}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-fg-muted">{post.summary}</p>
          {post.tags.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <TagPill key={tag} tag={tag} />
              ))}
            </div>
          )}
        </header>

        <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_14rem]">
          <div className="prose max-w-3xl">
            <MDXContent code={post.mdx} components={mdxComponents} />
          </div>
          <aside className="hidden xl:block">
            <div className="sticky top-8">
              <Toc entries={post.toc} />
            </div>
          </aside>
        </div>

        <footer className="mt-16 max-w-3xl border-t border-border pt-8">
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-fg-muted">
            <ExternalLink href={editUrl} className="hover:text-fg">
              Edit on GitHub
            </ExternalLink>
            <ExternalLink
              href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(`${site.url}/blog/${post.slug}`)}&text=${encodeURIComponent(post.title)}&via=${site.social.twitterHandle.slice(1)}`}
              className="hover:text-fg"
            >
              Share on Twitter
            </ExternalLink>
          </div>
          <nav aria-label="Adjacent posts" className="mt-8 grid gap-4 sm:grid-cols-2">
            {older ? (
              <Link
                to="/blog/$slug"
                params={{ slug: older.slug }}
                className="group rounded-lg border border-border p-4 transition-colors hover:border-accent"
              >
                <span className="text-xs tracking-widest text-fg-muted uppercase">Older</span>
                <span className="mt-1 block font-medium group-hover:text-accent">
                  {older.title}
                </span>
              </Link>
            ) : (
              <span />
            )}
            {newer && (
              <Link
                to="/blog/$slug"
                params={{ slug: newer.slug }}
                className="group rounded-lg border border-border p-4 text-right transition-colors hover:border-accent"
              >
                <span className="text-xs tracking-widest text-fg-muted uppercase">Newer</span>
                <span className="mt-1 block font-medium group-hover:text-accent">
                  {newer.title}
                </span>
              </Link>
            )}
          </nav>
          <div className="mt-12">
            <Newsletter />
          </div>
          <Comments />
        </footer>
      </article>
    </main>
  )
}
