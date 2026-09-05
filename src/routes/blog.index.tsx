import { createFileRoute, Link } from '@tanstack/react-router'
import { listPosts, listTags } from '@/server/posts'
import { PostsByYear } from '@/components/PostList'
import { PageHeader } from '@/components/PageHeader'
import { TagPill } from '@/components/TagPill'
import { seo } from '@/lib/seo'

export const Route = createFileRoute('/blog/')({
  loader: async () => {
    const [posts, tags] = await Promise.all([listPosts(), listTags()])
    return { posts, tags }
  },
  head: () => seo({ title: 'Blog', path: '/blog' }),
  component: BlogIndex,
})

function BlogIndex() {
  const { posts, tags } = Route.useLoaderData()
  return (
    <main id="main" className="container-wide py-8">
      <PageHeader
        title="Blog"
        lede={
          <>
            Notes on web engineering, tooling, and leading teams.{' '}
            <Link to="/tags" className="text-accent hover:text-accent-hover">
              Browse by tag
            </Link>
            .
          </>
        }
      />
      <div className="mb-10 flex flex-wrap gap-2">
        {tags.slice(0, 12).map((t) => (
          <TagPill key={t.slug} tag={t.tag} count={t.count} />
        ))}
      </div>
      {posts.length ? <PostsByYear posts={posts} /> : <p>No posts yet.</p>}
    </main>
  )
}
