import type { Talk, TalkLinkKind } from '@content/speaking'
import { formatDate } from '@/lib/date'

const kindLabel: Record<TalkLinkKind, string> = {
  slides: 'Slides',
  video: 'Video',
  repo: 'Code',
  podcast: 'Podcast',
  link: 'Event',
}

export function TalkItem({ talk, compact = false }: { talk: Talk; compact?: boolean }) {
  const place = talk.location ? [talk.location.city, talk.location.state].filter(Boolean).join(', ') : null
  return (
    <article className="grid gap-2 sm:grid-cols-[9rem_1fr] sm:gap-6">
      <div className="text-fg-muted text-sm tabular-nums">
        <time dateTime={talk.date}>{formatDate(talk.date, { month: 'short' })}</time>
        {place && !compact && <div className="mt-0.5 text-xs">{place}</div>}
      </div>
      <div>
        <h3 className="font-semibold tracking-tight">{talk.title}</h3>
        {!compact && <p className="text-fg-muted mt-1 text-sm leading-relaxed">{talk.description}</p>}
        {talk.links && talk.links.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {talk.links.map((link) => (
              <li key={link.url}>
                <a
                  href={link.url}
                  rel="noopener noreferrer"
                  className="border-border text-fg-muted hover:text-accent hover:border-accent inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium transition-colors"
                >
                  {kindLabel[link.kind]}
                  {link.title !== kindLabel[link.kind] && link.kind === 'link' ? `: ${link.title}` : ''}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  )
}
