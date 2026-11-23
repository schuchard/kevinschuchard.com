/**
 * The Timeline: every dated public thing on the site in one list, newest first.
 * The home page reads it as an extension of a resume. Pure functions over content
 * data, so the tests can pass fixtures.
 */
import type { Project } from '@content/projects'
import type { Talk } from '@content/speaking'
import type { WorkEntry } from '@content/work'

export type TimelineKind = 'work' | 'project' | 'post' | 'talk'

export const TIMELINE_KINDS: { key: TimelineKind; label: string; one: string }[] = [
  { key: 'work', label: 'Work', one: 'Role' },
  { key: 'project', label: 'Projects', one: 'Project' },
  { key: 'post', label: 'Writing', one: 'Post' },
  { key: 'talk', label: 'Speaking', one: 'Talk' },
]

/** What the Timeline shows (`?show=`). No value means everything. */
export const TIMELINE_VIEWS = ['work', 'project', 'post', 'talk'] as const
export type TimelineView = (typeof TIMELINE_VIEWS)[number]

export function parseTimelineView(value: unknown): TimelineView | undefined {
  return TIMELINE_VIEWS.find((v) => v === value)
}

export type TimelineEntry = {
  id: string
  /** Sort key, ISO. */
  date: string
  /** Projects and roles are dated to a month. */
  precision: 'day' | 'month'
  kind: TimelineKind
  title: string
  /** Only roles have one. */
  summary?: string
  /** A role held now. The Work view lists it first. */
  ongoing?: boolean
  /** The word over the right column, when it is more exact than the kind. */
  label?: string
  /** Right column: where, or with what. */
  detail: string
  /** A Post's slug. */
  post?: string
  href?: string
}

/** The minimum the Timeline needs from a Post. */
export type TimelinePost = { slug: string; title: string; date: string }

export type TimelineInput = {
  work: readonly WorkEntry[]
  projects: readonly Project[]
  talks: readonly Talk[]
  posts: readonly TimelinePost[]
}

/** The right column of a work row: the kind of row over where and when. */
export function workMeta(w: WorkEntry) {
  return {
    label: w.client ? 'Briebug client' : 'Role',
    detail: w.detail ?? `${w.org}, ${workRange(w)}`,
  }
}

function workRange(w: WorkEntry) {
  const from = w.from.slice(0, 4)
  const until = w.until?.slice(0, 4)
  if (!w.until) return `${from}–now`
  return from === until ? from : `${from}–${until}`
}

/** A talk given at several events is named after this one. */
const LEAD_EVENTS = new Set(['NgConf'])

const EVENT_NAMES: Record<string, string> = {
  RMA: 'Rocky Mountain Angular',
  NgConf: 'ng-conf',
}

type ParsedTalk = { talk: Talk; event: string | null; topic: string }

/**
 * Talk titles are written "Event - Topic" (one is "Event: Topic"). A Talk with
 * its own `event` field would make this parse unnecessary.
 */
function parseTalk(talk: Talk): ParsedTalk {
  const dash = talk.title.indexOf(' - ')
  if (dash > 0) {
    return { talk, event: talk.title.slice(0, dash), topic: talk.title.slice(dash + 3) }
  }
  const colon = talk.title.indexOf(': ')
  if (colon > 0 && !talk.location) {
    return { talk, event: talk.title.slice(0, colon), topic: talk.title.slice(colon + 2) }
  }
  return { talk, event: null, topic: talk.title }
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function eventName(event: string | null, talk: Talk): string {
  if (event) return EVENT_NAMES[event] ?? event
  return [talk.location?.city, talk.location?.state].filter(Boolean).join(', ')
}

/** A talk as the Speaking page shows it: the topic, the event, and the city. */
export function describeTalk(talk: Talk) {
  const { event, topic } = parseTalk(talk)
  const place = [talk.location?.city, talk.location?.state].filter(Boolean).join(', ')
  return { topic: capitalize(topic), event: eventName(event, talk), place: event ? place : '' }
}

/** A recording first: it is the proof. */
function talkHref(talk: Talk): string | undefined {
  const links = talk.links ?? []
  return (
    links.find((l) => l.kind === 'video') ??
    links.find((l) => l.kind === 'podcast') ??
    links.find((l) => l.kind === 'slides') ??
    links[0]
  )?.url
}

/** The same talk given at several events is one row. A podcast keeps its own row. */
function talkEntries(talks: readonly Talk[]): TimelineEntry[] {
  const groups = new Map<string, ParsedTalk[]>()
  for (const parsed of talks.map(parseTalk)) {
    const key = /podcast/i.test(parsed.topic)
      ? parsed.talk.title.toLowerCase()
      : parsed.topic.toLowerCase()
    groups.set(key, [...(groups.get(key) ?? []), parsed])
  }

  return [...groups.values()].map((group) => {
    const byDate = [...group].sort((a, b) => a.talk.date.localeCompare(b.talk.date))
    const lead = byDate.find((g) => g.event && LEAD_EVENTS.has(g.event)) ?? byDate[0]
    return {
      id: `talk-${lead.talk.title}-${lead.talk.date}`,
      date: lead.talk.date,
      precision: 'day',
      kind: 'talk',
      title: capitalize(byDate[0].topic),
      detail: eventName(lead.event, lead.talk),
      label: /podcast/i.test(lead.topic)
        ? 'Podcast'
        : /workshop/i.test(lead.topic)
          ? 'Workshop'
          : 'Talk',
      href: talkHref(lead.talk),
    }
  })
}

export function buildTimeline({ work, projects, talks, posts }: TimelineInput): TimelineEntry[] {
  const entries: TimelineEntry[] = [
    ...work.map((w) => ({
      id: `work-${w.title}-${w.org}`,
      date: `${w.from}-01`,
      precision: 'month' as const,
      kind: 'work' as const,
      title: w.title,
      summary: w.summary,
      ...workMeta(w),
      ongoing: !w.until,
      href: w.href,
    })),
    ...projects.map((p) => ({
      id: `project-${p.title}`,
      date: `${p.created}-01`,
      precision: 'month' as const,
      kind: 'project' as const,
      title: p.title,
      // The stack is on the Projects page. The Timeline keeps to what and when.
      detail: '',
      href: p.href,
    })),
    ...posts.map((p) => ({
      id: `post-${p.slug}`,
      date: p.date,
      precision: 'day' as const,
      kind: 'post' as const,
      title: p.title,
      detail: '',
      post: p.slug,
    })),
    ...talkEntries(talks),
  ]
  return entries.sort((a, b) => b.date.localeCompare(a.date))
}

/** One view of the Timeline. The Work view reads like a resume: the current role first. */
export function timelineView(entries: TimelineEntry[], view: TimelineView | undefined) {
  if (!view) return entries
  const filtered = entries.filter((e) => e.kind === view)
  if (view !== 'work') return filtered
  return [...filtered].sort((a, b) => Number(Boolean(b.ongoing)) - Number(Boolean(a.ongoing)))
}
