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
 * so root-relative links and images become absolute.
 */
export function absoluteUrl(href: string) {
  return href.startsWith('/') && !href.startsWith('//') ? `${site.url}${href}` : href
}

const feedComponents: MDXComponents = {
  a: ({ href = '', children, ...rest }: ComponentProps<'a'>) => (
    <a href={absoluteUrl(href)} {...rest}>
      {children}
    </a>
  ),
  // Code tokens carry Shiki colours as CSS variables that only the site's CSS reads.
  span: ({ style: _style, ...rest }: ComponentProps<'span'>) => <span {...rest} />,
  img: ({ src = '', alt = '', ...rest }: ComponentProps<'img'>) => (
    <img src={typeof src === 'string' ? absoluteUrl(src) : src} alt={alt} {...rest} />
  ),
}

export function postHtml(mdx: string) {
  return renderToStaticMarkup(<MDXContent code={mdx} components={feedComponents} />)
}

/** Wraps text in CDATA. A `]]>` inside is split across two sections. */
export function cdata(text: string) {
  return `<![CDATA[${text.replaceAll(']]>', ']]]]><![CDATA[>')}]]>`
}
