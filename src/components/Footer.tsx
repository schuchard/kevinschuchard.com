import { site } from '@content/site'
import { ExternalLink } from './ExternalLink'

export function Footer() {
  return (
    <footer className="sg-wrap sg-grid sg-foot">
      <p>
        © {new Date().getFullYear()} {site.name}
      </p>
      <ul>
        <li>
          <ExternalLink href={site.social.github}>GitHub</ExternalLink>
        </li>
        <li>
          <ExternalLink href={site.social.linkedin}>LinkedIn</ExternalLink>
        </li>
        <li>
          <ExternalLink href={site.social.twitter}>X</ExternalLink>
        </li>
      </ul>
      <ul>
        <li>
          <a href={`mailto:${site.author.email}`}>Email</a>
        </li>
        <li>
          <a href="/rss.xml">RSS</a>
        </li>
      </ul>
      <p className="sg-top">
        <a href="#main">Back to top</a>
      </p>
    </footer>
  )
}
