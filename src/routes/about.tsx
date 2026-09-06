import { createFileRoute, Link } from '@tanstack/react-router'
import { site } from '@content/site'
import { PageHeader } from '@/components/PageHeader'
import { ExternalLink } from '@/components/ExternalLink'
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

function About() {
  return (
    <main id="main" className="container-wide py-8">
      <PageHeader title="About" />
      <div className="grid gap-12 lg:grid-cols-[1fr_14rem]">
        <div className="prose max-w-3xl">
          <p className="lead">
            I&apos;m the Director of Engineering at{' '}
            <ExternalLink href={site.author.companyUrl}>Briebug</ExternalLink>, a Denver-based
            software consultancy, where I lead the engineering team and keep my hands in the code.
          </p>
          <p>
            Over the last decade I&apos;ve built for the web and led teams across consumer products,
            enterprise platforms, and real-time mission systems. The through-line is the same
            everywhere: build things that help people, and build them well enough that the next
            person can keep going.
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
        <aside className="space-y-6">
          <img
            src={site.author.avatar}
            alt={site.name}
            width="192"
            height="192"
            className="h-40 w-40 rounded-full border border-border object-cover"
          />
          <ul className="text-sm">
            <li>
              <ExternalLink
                href={site.social.github}
                className="text-accent hover:text-accent-hover"
              >
                GitHub
              </ExternalLink>
            </li>
            <li className="mt-1">
              <ExternalLink
                href={site.social.linkedin}
                className="text-accent hover:text-accent-hover"
              >
                LinkedIn
              </ExternalLink>
            </li>
            <li className="mt-1">
              <ExternalLink
                href={site.social.twitter}
                className="text-accent hover:text-accent-hover"
              >
                Twitter
              </ExternalLink>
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
