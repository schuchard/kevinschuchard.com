import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { listPostsByTag } from '@/server/posts'
import { PageHeader } from '@/components/PageHeader'
import { PostList } from '@/components/PostList'
import { seo } from '@/lib/seo'

export const Route = createFileRoute('/tags/$tag')({
  loader: async ({ params }) => {
    const result = await listPostsByTag({ data: params.tag })
    if (!result) throw notFound()
    return result
  },
  head: ({ loaderData, params }) =>
    seo({
      title: `Posts tagged ${loaderData?.tag ?? params.tag}`,
      path: `/tags/${params.tag}`,
    }),
  component: TagPage,
})

function TagPage() {
  const { tag, posts } = Route.useLoaderData()
  return (
    <main id="main" className="container-wide py-8">
      <PageHeader
        title={tag}
        lede={
          <>
            {posts.length} {posts.length === 1 ? 'post' : 'posts'}.{' '}
            <Link to="/tags" className="text-accent hover:text-accent-hover">
              All tags
            </Link>
          </>
        }
      />
      <PostList posts={posts} />
    </main>
  )
}
