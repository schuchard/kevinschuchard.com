import type { TocEntry } from '@/lib/mdx/toc'

export function Toc({ entries }: { entries: TocEntry[] }) {
  if (entries.length < 2) return null
  return (
    <nav aria-label="Table of contents" className="text-sm">
      <p className="text-fg-muted mb-3 text-xs font-semibold tracking-widest uppercase">
        On this page
      </p>
      <ul className="space-y-2">
        {entries.map((e) => (
          <li key={e.id} className={e.depth === 3 ? 'pl-4' : ''}>
            <a href={`#${e.id}`} className="text-fg-muted hover:text-fg transition-colors">
              {e.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
