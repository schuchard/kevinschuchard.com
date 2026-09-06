import { createFileRoute } from '@tanstack/react-router'
import { speakingTopics, talks } from '@content/speaking'
import { site } from '@content/site'
import { PageHeader } from '@/components/PageHeader'
import { TalkItem } from '@/components/TalkItem'
import { seo } from '@/lib/seo'

export const Route = createFileRoute('/speaking')({
  head: () =>
    seo({
      title: 'Speaking',
      description: 'Conference talks, meetup presentations, workshops, and podcast appearances.',
      path: '/speaking',
    }),
  component: Speaking,
})

function Speaking() {
  const sorted = [...talks].sort((a, b) => b.date.localeCompare(a.date))
  const byYear = new Map<string, typeof sorted>()
  for (const t of sorted) {
    const y = t.date.slice(0, 4)
    byYear.set(y, [...(byYear.get(y) ?? []), t])
  }

  return (
    <main id="main" className="container-wide py-8">
      <PageHeader
        title="Speaking"
        lede="Conference talks, meetup presentations, workshops, and podcast appearances."
      />
      <section
        className="mb-12 rounded-xl border border-border bg-bg-subtle p-6"
        aria-labelledby="topics"
      >
        <h2 id="topics" className="text-lg font-semibold tracking-tight">
          Topics I speak on
        </h2>
        <ul className="mt-3 grid gap-2 text-fg-muted sm:grid-cols-2">
          {speakingTopics.map((t) => (
            <li key={t} className="flex gap-2 text-sm">
              <span className="text-accent" aria-hidden="true">
                &mdash;
              </span>
              {t}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-fg-muted">
          Organizing something?{' '}
          <a
            href={`mailto:${site.author.email}`}
            className="font-medium text-accent hover:text-accent-hover"
          >
            Get in touch
          </a>
          .
        </p>
      </section>
      <div className="space-y-12">
        {[...byYear.entries()].map(([year, group]) => (
          <section key={year} aria-labelledby={`year-${year}`}>
            <h2
              id={`year-${year}`}
              className="border-b border-border pb-2 text-sm font-semibold tracking-widest text-fg-muted uppercase"
            >
              {year}
            </h2>
            <ul className="divide-y divide-border">
              {group.map((t) => (
                <li key={t.title + t.date} className="py-6">
                  <TalkItem talk={t} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  )
}
