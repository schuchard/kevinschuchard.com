import { createFileRoute, Link, notFound, redirect } from '@tanstack/react-router'
import { getTag } from '@/server/posts'
import { PageHead, PostRows, Section, plural } from '@/components/Page'
import { seo } from '@/lib/seo'
import { tagAliases } from '@/lib/tags'

export const Route = createFileRoute('/tags/$tag')({
  loader: async ({ params }) => {
    const alias = tagAliases[params.tag]
    if (alias) throw redirect({ to: '/tags/$tag', params: { tag: alias }, statusCode: 301 })
    const result = await getTag({ data: params.tag })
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
  // Notes are retired, so a Tag lists its Posts only.
  const { tag, posts } = Route.useLoaderData()
  return (
    <main id="main" className="sg-wrap">
      <PageHead
        title={tag}
        intro={
          <>
            {plural(posts.length, 'post')}. <Link to="/tags">All tags</Link>
          </>
        }
      />
      <Section id="sg-tag-posts" title="Posts">
        <PostRows posts={posts} />
      </Section>
    </main>
  )
}
