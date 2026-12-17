import { createFileRoute, Link } from '@tanstack/react-router'
import { site } from '@content/site'
import { ABOUT_AVATAR_SIZES, Avatar, avatarPreload } from '@/components/Avatar'
import { ExternalLink } from '@/components/ExternalLink'
import { PageHead } from '@/components/Page'
import { seo } from '@/lib/seo'
import { personLd, profilePageLd } from '@/lib/structured-data'

export const Route = createFileRoute('/about')({
  head: () => {
    const head = seo({
      title: 'About',
      path: '/about',
      jsonLd: [profilePageLd('/about'), personLd()],
    })
    return { ...head, links: [...head.links, avatarPreload(ABOUT_AVATAR_SIZES)] }
  },
  component: About,
})

function About() {
  return (
    <main id="main" className="sg-wrap">
      <PageHead title="About" />
      <section className="sg-grid sg-section sa-section" aria-label={`About ${site.name}`}>
        <div className="sa-side">
          <Avatar sizes={ABOUT_AVATAR_SIZES} />
          <ul className="sg-contact">
            <li>
              <ExternalLink href={site.social.linkedin}>LinkedIn</ExternalLink>
            </li>
            <li>
              <ExternalLink href={site.social.github}>GitHub</ExternalLink>
            </li>
            <li>
              <ExternalLink href={site.social.twitter}>X</ExternalLink>
            </li>
            <li>
              <a href={`mailto:${site.author.email}`}>Email</a>
            </li>
          </ul>
        </div>
        <div className="sa-body">
          <p>
            I&apos;m a {site.role} at Briebug. {site.intro}
          </p>
          <p>
            I believe people do their best work when they understand why a problem matters, know
            what&apos;s expected of them, and have the freedom to solve it.
          </p>
          <p>
            Pressure is a privilege that comes with doing meaningful work. I make decisions quickly
            and change course when the evidence changes. I like to ship early and often, and I hold
            a high bar for quality without letting perfection slow progress.
          </p>
          <p>
            Outside of work I build{' '}
            <ExternalLink href="https://lineupsmith.com">LineupSmith</ExternalLink>, which gives
            youth-baseball coaches fair, league-legal fielding rotations without the spreadsheet
            night. I&apos;ve spent more than twenty seasons coaching youth sports, so I know exactly
            how much of a coach&apos;s evening a lineup can eat, and giving that time back is the
            kind of problem I love to work on.
          </p>
          <p>
            Most of what I do comes back to building, learning, and passing it on: open source,{' '}
            <Link to="/speaking">speaking</Link> at conferences and meetups,{' '}
            <Link to="/blog">writing here</Link>, and coaching people, whether that&apos;s engineers
            growing into their next role or kids figuring out a new position.
          </p>
          <p>
            Away from the keyboard you&apos;ll find me outside, usually cycling, running, rucking,
            or riding motocross.
          </p>
        </div>
      </section>
    </main>
  )
}
