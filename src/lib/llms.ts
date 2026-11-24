import type { Project } from '@content/projects'
import { site } from '@content/site'
import type { Talk } from '@content/speaking'
import type { WorkEntry } from '@content/work'
import { describeTalk } from '@/lib/timeline'

/**
 * `/llms.txt` and `/llms-full.txt` (https://llmstxt.org): the site as Markdown for
 * language models and answer engines. Pure: the routes pass in the content.
 */
export type LlmsPost = {
  slug: string
  title: string
  summary: string
  date: string
  updated: string | null
  tags: readonly string[]
}

export type LlmsInput = {
  posts: readonly LlmsPost[]
  projects: readonly Project[]
  talks: readonly Talk[]
  work: readonly WorkEntry[]
}

const url = (path: string) => `${site.url}${path}`
const day = (iso: string) => iso.slice(0, 10)
const years = (w: WorkEntry) => {
  const from = w.from.slice(0, 4)
  const until = w.until ? w.until.slice(0, 4) : 'present'
  return from === until ? from : `${from}–${until}`
}

function intro(work: readonly WorkEntry[]) {
  const roles = work.map((w) => {
    const org = w.client ? `${w.org} (Briebug client)` : w.org
    return `- ${w.title}, ${org}, ${years(w)}${w.summary ? `: ${w.summary}` : ''}`
  })
  return [`# ${site.name}`, '', `> ${site.description}`, '', '## Work', '', ...roles]
}

export function llmsTxt({ posts, projects, talks, work }: LlmsInput) {
  const sortedTalks = [...talks].sort((a, b) => b.date.localeCompare(a.date))
  return [
    ...intro(work),
    '',
    '## Pages',
    '',
    `- [About](${url('/about')}): background, what I work on, and how to reach me`,
    `- [Writing](${url('/blog')}): all posts`,
    `- [Projects](${url('/projects')}): things I build outside client work`,
    `- [Speaking](${url('/speaking')}): talks and topics I speak on`,
    '',
    '## Writing',
    '',
    ...posts.map((p) => `- [${p.title}](${url(`/blog/${p.slug}`)}): ${p.summary} (${day(p.date)})`),
    '',
    '## Projects',
    '',
    // A Project on this site has a path for its `href`: make it absolute.
    ...projects.map(
      (p) => `- [${p.title}](${p.href.startsWith('/') ? url(p.href) : p.href}): ${p.description}`
    ),
    '',
    '## Talks',
    '',
    ...sortedTalks.map((t) => {
      const { topic, event } = describeTalk(t)
      return `- ${topic}${event ? `, ${event}` : ''} (${day(t.date)})`
    }),
    '',
    '## Optional',
    '',
    `- [Full text of every post](${url('/llms-full.txt')})`,
    `- [RSS feed](${url('/rss.xml')})`,
    `- [GitHub](${site.social.github})`,
    `- [LinkedIn](${site.social.linkedin})`,
    '',
  ].join('\n')
}

export function llmsFullTxt({
  posts,
  work,
}: Pick<LlmsInput, 'work'> & { posts: ReadonlyArray<LlmsPost & { body: string }> }) {
  const sections = posts.map((p) =>
    [
      '---',
      '',
      `# ${p.title}`,
      '',
      `URL: ${url(`/blog/${p.slug}`)}`,
      `Published: ${day(p.date)}`,
      ...(p.updated ? [`Updated: ${day(p.updated)}`] : []),
      ...(p.tags.length ? [`Tags: ${p.tags.join(', ')}`] : []),
      '',
      `> ${p.summary}`,
      '',
      p.body.trim(),
      '',
    ].join('\n')
  )
  return [...intro(work), '', '## Posts', '', ...sections].join('\n')
}
