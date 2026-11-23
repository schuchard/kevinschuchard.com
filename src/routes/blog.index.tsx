import { createFileRoute, Link } from '@tanstack/react-router'
import { listPosts, listTags } from '@/server/posts'
import { PageHead, PostRows, Section } from '@/components/Page'
import { seo } from '@/lib/seo'

export const Route = createFileRoute('/blog/')({
  loader: async () => {
    const [posts, tags] = await Promise.all([listPosts(), listTags()])
    return { posts, tags }
  },
  head: () => seo({ title: 'Writing', path: '/blog' }),
  component: BlogIndex,
})

/** One list, newest first. The year is in the date, and the tags are in the rail. */
function BlogIndex() {
  const { posts, tags } = Route.useLoaderData()
  return (
    <main id="main" className="sg-wrap">
      <PageHead title="Writing" intro="Notes on web engineering, tooling, and leading teams." />
      <Section
        id="sg-posts"
        title="Posts"
        rail={
          <ul className="rc-filter" aria-label="Tags">
            {tags.slice(0, 8).map((t) => (
              <li key={t.slug}>
                <Link to="/tags/$tag" params={{ tag: t.slug }}>
                  {t.tag}
                  <i>{t.count}</i>
                </Link>
              </li>
            ))}
            <li>
              <Link to="/tags">All tags</Link>
            </li>
          </ul>
        }
      >
        <PostRows posts={posts} />
      </Section>
    </main>
  )
}
