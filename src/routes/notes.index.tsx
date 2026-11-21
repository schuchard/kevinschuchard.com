import { createFileRoute, Link } from '@tanstack/react-router'
import { listNotes } from '@/server/notes'
import { PageHeader } from '@/components/PageHeader'
import { NoteList } from '@/components/NoteList'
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
        <NoteList notes={notes} />
      )}
    </main>
  )
}
