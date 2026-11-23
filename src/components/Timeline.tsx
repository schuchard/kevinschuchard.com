// The home page Timeline: one chronological list of roles, projects, posts, and
// talks. The filter in the rail sets `?show=` on the home route.
import { Link, getRouteApi, useNavigate } from '@tanstack/react-router'
import { shortDate } from '@/lib/date'
import {
  TIMELINE_KINDS,
  timelineView,
  type TimelineEntry,
  type TimelineKind,
  type TimelineView,
} from '@/lib/timeline'
import { ExternalLink } from './ExternalLink'

const home = getRouteApi('/')

const KIND_NAME = Object.fromEntries(TIMELINE_KINDS.map((k) => [k.key, k.one])) as Record<
  TimelineKind,
  string
>

function EntryTitle({ entry }: { entry: TimelineEntry }) {
  if (entry.post) {
    return (
      <Link to="/blog/$slug" params={{ slug: entry.post }}>
        {entry.title}
      </Link>
    )
  }
  if (entry.href) return <ExternalLink href={entry.href}>{entry.title}</ExternalLink>
  return <>{entry.title}</>
}

export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  const search = home.useSearch()
  const navigate = useNavigate()
  // A kind with no entries falls back to everything.
  const show = entries.some((e) => e.kind === search.show) ? search.show : undefined
  const visible = timelineView(entries, show)

  const options: { view: TimelineView | undefined; label: string; n: number }[] = [
    { view: undefined, label: 'Everything', n: entries.length },
    ...TIMELINE_KINDS.map((k) => ({
      view: k.key,
      label: k.label,
      n: entries.filter((e) => e.kind === k.key).length,
    })).filter((o) => o.n > 0),
  ]

  return (
    <section className="sg-grid sg-section rc-section" aria-labelledby="rc-title">
      <div className="sg-label">
        <h2 id="rc-title">Timeline</h2>
        <div className="rc-filter" role="group" aria-label="Choose what the timeline shows">
          {options.map((o) => (
            <button
              key={o.label}
              type="button"
              aria-pressed={show === o.view}
              onClick={() =>
                void navigate({
                  to: '/',
                  search: (prev) => ({ ...prev, show: o.view }),
                  replace: true,
                  resetScroll: false,
                })
              }
            >
              {o.label}
              <i>{o.n}</i>
            </button>
          ))}
        </div>
      </div>

      <ol className="sg-rows rc-list">
        {visible.map((e) => (
          <li key={e.id}>
            <time dateTime={e.date.slice(0, e.precision === 'day' ? 10 : 7)}>
              {shortDate(e.date, e.precision)}
            </time>
            <div>
              <h3>
                <EntryTitle entry={e} />
              </h3>
              {e.summary && <p>{e.summary}</p>}
            </div>
            <span className="sg-meta">
              <span>{e.label ?? KIND_NAME[e.kind]}</span>
              {e.detail && <span>{e.detail}</span>}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
