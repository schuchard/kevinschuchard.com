import { createFileRoute } from '@tanstack/react-router'
import { site } from '@content/site'
import { speakingTopics, talkLinkLabel, talks } from '@content/speaking'
import { ExternalLink } from '@/components/ExternalLink'
import { PageHead, Section } from '@/components/Page'
import { shortDate } from '@/lib/date'
import { describeTalk } from '@/lib/timeline'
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
  return (
    <main id="main" className="sg-wrap">
      <PageHead
        title="Speaking"
        intro="Conference talks, meetup presentations, workshops, and podcast appearances."
      />
      <Section
        id="sg-topics"
        title="Topics I speak on"
        note={
          <>
            Organizing something? <a href={`mailto:${site.author.email}`}>Get in touch</a>.
          </>
        }
      >
        <ol className="sg-rows rc-list is-plain">
          {speakingTopics.map((topic) => (
            <li key={topic}>
              <div>
                <h3>{topic}</h3>
              </div>
            </li>
          ))}
        </ol>
      </Section>
      <Section id="sg-talks" title="Talks">
        <ol className="sg-rows rc-list rc-talks">
          {sorted.map((t) => {
            const { topic, event, place } = describeTalk(t)
            // Recordings, slides, and code. The event's own page adds little.
            const links = (t.links ?? []).filter((l) => l.kind !== 'link')
            return (
              <li key={t.title + t.date}>
                <time dateTime={t.date}>{shortDate(t.date)}</time>
                <div>
                  <h3>{topic}</h3>
                  {links.length > 0 && (
                    <ul className="rc-links">
                      {links.map((link) => (
                        <li key={link.url}>
                          <ExternalLink href={link.url}>{talkLinkLabel[link.kind]}</ExternalLink>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {/* Narrow screens: the event sits on the date's line, the place under the topic. */}
                <span className="sg-meta rc-split">
                  <span className="rc-kind">{event}</span>
                  {place && <span>{place}</span>}
                </span>
              </li>
            )
          })}
        </ol>
      </Section>
    </main>
  )
}
