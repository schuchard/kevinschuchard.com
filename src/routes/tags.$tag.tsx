import { createFileRoute, Link, notFound, redirect } from '@tanstack/react-router'
import { getTag } from '@/server/posts'
import { PageHeader } from '@/components/PageHeader'
import { PostList } from '@/components/PostList'
import { NoteList } from '@/components/NoteList'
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

function count(n: number, noun: string) {
  return `${n} ${noun}${n === 1 ? '' : 's'}`
}

function TagPage() {
  const { tag, posts, notes } = Route.useLoaderData()
  const counts = [
    posts.length > 0 && count(posts.length, 'post'),
    notes.length > 0 && count(notes.length, 'note'),
  ].filter(Boolean)
  return (
    <main id="main" className="container-wide py-8">
      <PageHeader
        title={tag}
        lede={
          <>
            {counts.join(' and ')}.{' '}
            <Link to="/tags" className="text-accent hover:text-accent-hover">
              All tags
            </Link>
          </>
        }
      />
      {posts.length > 0 && <PostList posts={posts} />}
      {notes.length > 0 && (
        <section className="mt-12" aria-labelledby="tag-notes">
          <h2
            id="tag-notes"
            className="border-b border-border pb-2 text-sm font-semibold tracking-widest text-fg-muted uppercase"
          >
            Notes
          </h2>
          <NoteList notes={notes} headingLevel="h3" />
        </section>
      )}
    </main>
  )
}
