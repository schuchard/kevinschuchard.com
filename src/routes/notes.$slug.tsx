import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { MDXContent } from '@content-collections/mdx/react'
import { getNote } from '@/server/notes'
import { mdxComponents } from '@/components/mdx'
import { TagPill } from '@/components/TagPill'
import { formatDate } from '@/lib/date'
import { seo } from '@/lib/seo'

export const Route = createFileRoute('/notes/$slug')({
  loader: async ({ params }) => {
    const note = await getNote({ data: params.slug })
    if (!note) throw notFound()
    return note
  },
  head: ({ loaderData }) =>
    loaderData
      ? seo({
          title: loaderData.title,
          path: `/notes/${loaderData.slug}`,
          type: 'article',
          publishedTime: loaderData.date,
        })
      : {},
  component: NotePage,
})

function NotePage() {
  const note = Route.useLoaderData()
  return (
    <main id="main" className="container-prose py-8">
      <article>
        <header className="mb-8">
          <Link to="/notes" className="text-sm text-fg-muted hover:text-fg">
            &larr; Notes
          </Link>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
            {note.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-fg-muted">
            <time dateTime={note.date}>{formatDate(note.date)}</time>
            <span aria-hidden="true">·</span>
            <span>{note.readingTime}</span>
          </div>
          {note.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {note.tags.map((tag) => (
                <TagPill key={tag} tag={tag} />
              ))}
            </div>
          )}
        </header>
        <div className="prose">
          <MDXContent code={note.mdx} components={mdxComponents} />
        </div>
      </article>
    </main>
  )
}
