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
import { SiteLink } from './SiteLink'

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
  if (entry.href) return <SiteLink href={entry.href}>{entry.title}</SiteLink>
  return <>{entry.title}</>
}

export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  const search = home.useSearch()
  const navigate = useNavigate()
  // A kind with no entries falls back to everything.
  const show = entries.some((e) => e.kind === search.show) ? search.show : undefined
  const visible = timelineView(entries, show)

  // `short` is the label on a narrow screen, where the five options share one line.
  const options: { view: TimelineView | undefined; label: string; short?: string; n: number }[] = [
    { view: undefined, label: 'Everything', short: 'All', n: entries.length },
    ...TIMELINE_KINDS.map((k) => ({
      view: k.key,
      label: k.label,
      n: entries.filter((e) => e.kind === k.key).length,
    })).filter((o) => o.n > 0),
  ]

  return (
    <section className="sg-grid sg-section rc-section rc-timeline" aria-labelledby="rc-title">
      <div className="sg-label">
        <h2 id="rc-title">Timeline</h2>
        <div
          className="rc-filter rc-kinds"
          role="group"
          aria-label="Choose what the timeline shows"
        >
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
              {/* `data-label` keeps the width of the bold, pressed label. */}
              <span className="rc-name" data-label={o.short ?? o.label}>
                {o.short ? (
                  <>
                    <span className="rc-long">{o.label}</span>
                    <span className="rc-short">{o.short}</span>
                  </>
                ) : (
                  o.label
                )}
              </span>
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
            {/* Narrow screens: the kind sits on the date's line, the detail under the title. */}
            <span className="sg-meta rc-split">
              <span className="rc-kind">{e.label ?? KIND_NAME[e.kind]}</span>
              {e.detail && <span>{e.detail}</span>}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
