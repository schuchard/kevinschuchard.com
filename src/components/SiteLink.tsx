import type { ReactNode } from 'react'
import { useRouter } from '@tanstack/react-router'
import { ExternalLink } from './ExternalLink'

/**
 * A link from content data (a Project's `href`): a path on this site ("/…")
 * stays in the tab and goes through the router; anything else opens in a new
 * tab. A modified click (new tab, new window) keeps the browser's default.
 */
export function SiteLink({ href, children }: { href: string; children: ReactNode }) {
  const router = useRouter()
  if (!href.startsWith('/')) return <ExternalLink href={href}>{children}</ExternalLink>
  return (
    <a
      href={href}
      onClick={(e) => {
        if (e.defaultPrevented || e.button !== 0) return
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        void router.navigate({ href })
      }}
    >
      {children}
    </a>
  )
}
