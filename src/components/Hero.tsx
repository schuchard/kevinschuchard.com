import { site } from '@content/site'
import { Avatar, HERO_AVATAR_SIZES } from './Avatar'
import { ExternalLink } from './ExternalLink'

/** The top of the home page: the name, a photo, a short intro, and where to reach me. */
export function Hero() {
  return (
    <section className="sg-grid sg-hero">
      <h1>{site.name}</h1>
      {/* The photo is a second way into Snow Line, the game in the rule below. */}
      <Avatar sizes={HERO_AVATAR_SIZES} data-snowline-trigger />
      <div className="sg-hero-text">
        <p className="sg-intro">
          I lead engineering teams and shape how they work: the platforms they build on, the
          standards they hold to, and how they build with AI. I&apos;ve built for MapQuest, Maxar,
          and SiriusXM, and I built{' '}
          <ExternalLink href="https://lineupsmith.com">LineupSmith</ExternalLink> for my fellow
          youth-baseball coaches.
        </p>
      </div>
      <ul className="sg-contact">
        <li>
          <ExternalLink href={site.social.linkedin}>LinkedIn</ExternalLink>
        </li>
        <li>
          <ExternalLink href={site.social.github}>GitHub</ExternalLink>
        </li>
        <li>
          <a href={`mailto:${site.author.email}`}>Email</a>
        </li>
      </ul>
    </section>
  )
}
