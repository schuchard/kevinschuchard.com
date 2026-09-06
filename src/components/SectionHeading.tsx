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
        {children && <p className="mt-1 text-fg-muted">{children}</p>}
      </div>
      {to && (
        <Link to={to} className="shrink-0 text-sm font-medium text-accent hover:text-accent-hover">
          {linkLabel ?? 'View all'} &rarr;
        </Link>
      )}
    </div>
  )
}
