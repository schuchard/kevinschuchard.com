import { createFileRoute, Link } from '@tanstack/react-router'
import { listNotes } from '@/server/notes'
import { PageHeader } from '@/components/PageHeader'
import { formatDate } from '@/lib/date'
import { seo } from '@/lib/seo'

export const Route = createFileRoute('/notes/')({
  loader: () => listNotes(),
  head: () =>
    seo({
      title: 'Notes',
      description: 'Short notes and quick thoughts that do not need a full post.',
      path: '/notes',
    }),
  component: NotesIndex,
})

function NotesIndex() {
  const notes = Route.useLoaderData()
  return (
    <main id="main" className="container-wide py-8">
      <PageHeader
        title="Notes"
        lede={
          <>
            Short thoughts that do not need a full post. Longer writing lives on the{' '}
            <Link to="/blog" className="text-accent hover:text-accent-hover">
              blog
            </Link>
            .
          </>
        }
      />
      {notes.length === 0 ? (
        <p className="text-fg-muted">Nothing here yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {notes.map((n) => (
            <li key={n.slug} className="py-5">
              <article className="grid gap-1 sm:grid-cols-[9rem_1fr] sm:gap-6">
                <time dateTime={n.date} className="text-sm text-fg-muted tabular-nums">
                  {formatDate(n.date, { month: 'short' })}
                </time>
                <div>
                  <h2 className="text-lg font-semibold tracking-tight">
                    <Link
                      to="/notes/$slug"
                      params={{ slug: n.slug }}
                      className="text-fg transition-colors hover:text-accent"
                    >
                      {n.title}
                    </Link>
                  </h2>
                  <p className="mt-1 text-xs text-fg-muted">{n.readingTime}</p>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
