import { Link } from '@tanstack/react-router'
import { navLinks, site } from '@content/site'
import { ThemeToggle } from './ThemeToggle'

export function Header() {
  return (
    <header className="container-wide flex items-center justify-between py-8">
      <Link
        to="/"
        className="text-lg font-semibold tracking-tight whitespace-nowrap text-fg hover:no-underline"
        aria-label={`${site.name}, home`}
      >
        <span className="sm:hidden" aria-hidden="true">
          KS
        </span>
        <span className="hidden sm:inline">{site.name}</span>
      </Link>
      <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2">
        {navLinks.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className="rounded-md px-2 py-1.5 text-sm font-medium text-fg-muted transition-colors hover:bg-bg-subtle hover:text-fg sm:px-3"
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
