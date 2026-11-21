import { Link } from '@tanstack/react-router'
import type { NoteSummary } from '@/server/notes'
import { formatDate } from '@/lib/date'

export function NoteList({
  notes,
  headingLevel = 'h2',
}: {
  notes: NoteSummary[]
  /** Use `h3` when the list sits under its own `h2`. */
  headingLevel?: 'h2' | 'h3'
}) {
  const Heading = headingLevel
  return (
    <ul className="divide-y divide-border">
      {notes.map((n) => (
        <li key={n.slug} className="py-5">
          <article className="grid gap-1 sm:grid-cols-[9rem_1fr] sm:gap-6">
            <time dateTime={n.date} className="text-sm text-fg-muted tabular-nums">
              {formatDate(n.date, { month: 'short' })}
            </time>
            <div>
              <Heading className="text-lg font-semibold tracking-tight">
                <Link
                  to="/notes/$slug"
                  params={{ slug: n.slug }}
                  className="text-fg transition-colors hover:text-accent"
                >
                  {n.title}
                </Link>
              </Heading>
              <p className="mt-1 text-xs text-fg-muted">{n.readingTime}</p>
            </div>
          </article>
        </li>
      ))}
    </ul>
  )
}
