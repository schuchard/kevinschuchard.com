import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

export function SectionHeading({
  title,
  to,
  linkLabel,
  children,
}: {
  title: string
  to?: '/blog' | '/projects' | '/speaking' | '/about' | '/tags'
  linkLabel?: string
  children?: ReactNode
}) {
  return (
    <div className="mb-6 flex items-baseline justify-between gap-4">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        {children && <p className="text-fg-muted mt-1">{children}</p>}
      </div>
      {to && (
        <Link to={to} className="text-accent hover:text-accent-hover shrink-0 text-sm font-medium">
          {linkLabel ?? 'View all'} &rarr;
        </Link>
      )}
    </div>
  )
}
