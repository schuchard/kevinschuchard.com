import { Link } from '@tanstack/react-router'
import { tagSlug } from '@/lib/tags'

export function TagPill({ tag, count }: { tag: string; count?: number }) {
  return (
    <Link
      to="/tags/$tag"
      params={{ tag: tagSlug(tag) }}
      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg-subtle px-2.5 py-0.5 text-xs font-medium text-fg-muted transition-colors hover:text-accent"
    >
      {tag}
      {count !== undefined && <span className="text-fg-muted/70 tabular-nums">{count}</span>}
    </Link>
  )
}
