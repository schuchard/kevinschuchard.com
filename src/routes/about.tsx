import { createFileRoute, Link } from '@tanstack/react-router'
import { site } from '@content/site'
import { highlights, roles } from '@content/work'
import { PageHeader } from '@/components/PageHeader'
import { seo } from '@/lib/seo'

export const Route = createFileRoute('/about')({
  head: () =>
    seo({
      title: 'About',
      description: `About ${site.name}, ${site.author.occupation} at ${site.author.company}.`,
      path: '/about',
    }),
  component: About,
})

function period(start: string, end?: string) {
  const fmt = (ym: string) =>
    new Date(`${ym}-01T00:00:00Z`).toLocaleDateString(site.locale, {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    })
  return `${fmt(start)} – ${end ? fmt(end) : 'Present'}`
}

function About() {
  return (
    <main id="main" className="container-wide py-8">
      <PageHeader title="About" />
      <div className="grid gap-12 lg:grid-cols-[1fr_16rem]">
        <div className="prose max-w-3xl">
          <p className="lead">
            I&apos;m the Director of Engineering at <a href={site.author.companyUrl}>Briebug</a>, a
            Denver-based software consultancy, where I lead the engineering organization and still
            ship production code.
          </p>
          <p>
            Over the last decade I have built for the web with Angular, Node, and TypeScript and led
            teams for clients like MapQuest, FedEx, Maxar, and SiriusXM. Most recently I wrote the
            AI-assisted development standards my teams work by: the same expectations for code
            quality, review discipline, and security awareness, applied with more leverage.
          </p>
          <p>
            Outside of work I build <a href="https://lineupsmith.com">LineupSmith</a>, a SaaS
            product that generates fair, league-legal youth-baseball fielding rotations. It runs on
            React, TanStack Start, Cloudflare Workers, and Supabase, and it is where I prove out the
            practices I ask my teams to follow.
          </p>
          <p>
            I like sharing what I learn: open source like the{' '}
            <a href="https://github.com/briebug/jest-schematic">Angular Jest schematic</a> and the{' '}
            <a href="https://github.com/schuchard/prettier-schematic">Prettier schematic</a>,{' '}
            <Link to="/speaking">speaking</Link> at conferences and meetups, and{' '}
            <Link to="/blog">writing here</Link>. If it makes the developer experience better,
            I&apos;m probably into it.
          </p>
          <p>When I&apos;m not writing code, you&apos;ll find me swimming, biking, or running.</p>

          <h2>Experience</h2>
          <ol className="not-prose ml-2 border-l border-border pl-6">
            {roles.map((r) => (
              <li key={r.title + r.start} className="relative pb-8 last:pb-0">
                <span
                  className="absolute top-1.5 -left-[1.95rem] h-3 w-3 rounded-full border-2 border-bg bg-accent"
                  aria-hidden="true"
                />
                <p className="text-xs font-medium tracking-wide text-fg-muted uppercase">
                  {period(r.start, r.end)}
                </p>
                <h3 className="mt-1 font-semibold tracking-tight">
                  {r.title}
                  <span className="font-normal text-fg-muted">
                    {' '}
                    · {r.org}
                    {r.client ? ` for ${r.client}` : ''}
                  </span>
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-fg-muted">{r.summary}</p>
              </li>
            ))}
          </ol>
        </div>
        <aside className="space-y-8">
          <img
            src={site.author.avatar}
            alt={site.name}
            width="192"
            height="192"
            className="h-40 w-40 rounded-full border border-border object-cover"
          />
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-1">
            {highlights.map((h) => (
              <div key={h.label} className="rounded-lg border border-border p-3">
                <dt className="text-xs text-fg-muted">{h.label}</dt>
                <dd className="text-2xl font-semibold tracking-tight tabular-nums">{h.value}</dd>
              </div>
            ))}
          </dl>
          <ul className="text-sm">
            <li>
              <a href={site.social.github} className="text-accent hover:text-accent-hover">
                GitHub
              </a>
            </li>
            <li className="mt-1">
              <a href={site.social.linkedin} className="text-accent hover:text-accent-hover">
                LinkedIn
              </a>
            </li>
            <li className="mt-1">
              <a href={site.social.twitter} className="text-accent hover:text-accent-hover">
                Twitter
              </a>
            </li>
            <li className="mt-1">
              <a
                href={`mailto:${site.author.email}`}
                className="text-accent hover:text-accent-hover"
              >
                Email
              </a>
            </li>
          </ul>
        </aside>
      </div>
    </main>
  )
}
