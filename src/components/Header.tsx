import { Link } from '@tanstack/react-router'
import { navLinks, site } from '@content/site'
import { ThemeToggle } from './ThemeToggle'

export function Header() {
  return (
    <header className="container-wide flex items-center justify-between py-8">
      <Link to="/" className="text-fg text-lg font-semibold tracking-tight hover:no-underline">
        {site.name}
      </Link>
      <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2">
        {navLinks.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className="text-fg-muted hover:text-fg hover:bg-bg-subtle rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors sm:px-3"
            activeProps={{ className: 'text-fg' }}
          >
            {link.label}
          </Link>
        ))}
        <ThemeToggle />
      </nav>
    </header>
  )
}
