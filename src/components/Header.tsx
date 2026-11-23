import { Link } from '@tanstack/react-router'
import { navLinks, site } from '@content/site'
import { ThemeToggle } from './ThemeToggle'

/** The page is about the person, so the header names a profession, not an employer. */
export function Header() {
  return (
    <header className="sg-wrap sg-grid sg-head">
      <Link to="/" className="sg-mark" aria-label={`${site.name}, home`}>
        <span className="sg-mark-tile" aria-hidden="true">
          KS
        </span>
        {site.name}
      </Link>
      <p className="sg-role">Engineering leader · Web platform architect</p>
      <nav aria-label="Primary" className="sg-nav">
        {navLinks.map((l) => (
          <Link key={l.to} to={l.to} activeProps={{ className: 'is-active' }}>
            {l.label}
          </Link>
        ))}
        <ThemeToggle />
      </nav>
    </header>
  )
}
