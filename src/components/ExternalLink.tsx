import type { ComponentProps } from 'react'

/** Anchor for off-site URLs: opens in a new tab with the safe rel attributes. */
export function ExternalLink({ children, ...props }: ComponentProps<'a'>) {
  return (
    <a target="_blank" rel="noopener noreferrer" {...props}>
      {children}
    </a>
  )
}
