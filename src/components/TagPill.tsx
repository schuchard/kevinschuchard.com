import { Link } from '@tanstack/react-router'
import { tagSlug } from '@/lib/tags'

export function TagPill({ tag, count }: { tag: string; count?: number }) {
  return (
    <Link
      to="/tags/$tag"
      params={{ tag: tagSlug(tag) }}
      className="bg-bg-subtle text-fg-muted hover:text-accent border-border inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors"
    >
      {tag}
      {count !== undefined && <span className="text-fg-muted/70 tabular-nums">{count}</span>}
    </Link>
  )
}
