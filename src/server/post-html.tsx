import type { ComponentProps } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MDXContent } from '@content-collections/mdx/react'
import type { MDXComponents } from 'mdx/types'
import { site } from '@content/site'

/**
 * A Post body as plain HTML, for the full-content RSS feed. Server-only.
 *
 * The page components need the router (Link) and the browser (copy button), so
 * the feed uses plain elements. Feed readers show the HTML away from the site,
 * so root-relative URLs become absolute.
 */
export function absoluteUrl(href: string) {
  return href.startsWith('/') && !href.startsWith('//') ? `${site.url}${href}` : href
}

const feedComponents: MDXComponents = {
  // Code tokens carry Shiki colours as CSS variables that only the site's CSS reads.
  span: ({ style: _style, ...rest }: ComponentProps<'span'>) => <span {...rest} />,
}

/**
 * Root-relative `src`, `href`, and `poster` values become absolute. This runs on the
 * HTML, not through MDX components, because JSX written in a Post (like `<video>`)
 * does not go through the components map.
 */
export function absolutizeUrls(html: string) {
  return html.replace(
    /\b(src|href|poster)="(\/[^"]*)"/g,
    (_, attr: string, url: string) => `${attr}="${absoluteUrl(url)}"`
  )
}

export function postHtml(mdx: string) {
  return absolutizeUrls(renderToStaticMarkup(<MDXContent code={mdx} components={feedComponents} />))
}

/** Wraps text in CDATA. A `]]>` inside is split across two sections. */
export function cdata(text: string) {
  return `<![CDATA[${text.replaceAll(']]>', ']]]]><![CDATA[>')}]]>`
}
