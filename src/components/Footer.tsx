import { Link } from '@tanstack/react-router'
import { site } from '@content/site'
import { ExternalLink } from './ExternalLink'

export function Footer() {
  return (
    <footer className="container-wide mt-24 border-t border-border py-10">
      <div className="flex flex-col items-start justify-between gap-4 text-sm text-fg-muted sm:flex-row sm:items-center">
        <p>
          © {new Date().getFullYear()} {site.name}
        </p>
        <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <li>
            <ExternalLink href={site.social.github} className="hover:text-fg">
              GitHub
            </ExternalLink>
          </li>
          <li>
            <ExternalLink href={site.social.linkedin} className="hover:text-fg">
              LinkedIn
            </ExternalLink>
          </li>
          <li>
            <ExternalLink href={site.social.twitter} className="hover:text-fg">
              Twitter
            </ExternalLink>
          </li>
          <li>
            <a href={`mailto:${site.author.email}`} className="hover:text-fg">
              Email
            </a>
          </li>
          <li>
            <Link to="/notes" className="hover:text-fg">
              Notes
            </Link>
          </li>
          <li>
            <a href="/rss.xml" className="hover:text-fg">
              RSS
            </a>
          </li>
        </ul>
      </div>
    </footer>
  )
}
