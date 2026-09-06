import type { Talk, TalkLinkKind } from '@content/speaking'
import { formatDate } from '@/lib/date'
import { ExternalLink } from './ExternalLink'

const kindLabel: Record<TalkLinkKind, string> = {
  slides: 'Slides',
  video: 'Video',
  repo: 'Code',
  podcast: 'Podcast',
  link: 'Event',
}

export function TalkItem({ talk, compact = false }: { talk: Talk; compact?: boolean }) {
  const place = talk.location
    ? [talk.location.city, talk.location.state].filter(Boolean).join(', ')
    : null
  return (
    <article className="grid gap-2 sm:grid-cols-[9rem_1fr] sm:gap-6">
      <div className="text-sm text-fg-muted tabular-nums">
        <time dateTime={talk.date}>{formatDate(talk.date, { month: 'short' })}</time>
        {place && !compact && <div className="mt-0.5 text-xs">{place}</div>}
      </div>
      <div>
        <h3 className="font-semibold tracking-tight">{talk.title}</h3>
        {!compact && (
          <p className="mt-1 text-sm leading-relaxed text-fg-muted">{talk.description}</p>
        )}
        {talk.links && talk.links.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {talk.links.map((link) => (
              <li key={link.url}>
                <ExternalLink
                  href={link.url}
                  className="inline-flex items-center rounded-md border border-border px-2 py-0.5 text-xs font-medium text-fg-muted transition-colors hover:border-accent hover:text-accent"
                >
                  {kindLabel[link.kind]}
                  {link.title !== kindLabel[link.kind] && link.kind === 'link'
                    ? `: ${link.title}`
                    : ''}
                </ExternalLink>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  )
}
