import type { ComponentProps } from 'react'
import { Link } from '@tanstack/react-router'
import type { MDXComponents } from 'mdx/types'
import { Pre } from './Pre'

function A({ href = '', children, ...rest }: ComponentProps<'a'>) {
  const internal = href.startsWith('/') && !href.startsWith('//')
  if (internal) {
    return (
      <Link to={href} {...(rest as Record<string, unknown>)}>
        {children}
      </Link>
    )
  }
  const external = /^https?:\/\//.test(href)
  return (
    <a
      href={href}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      {...rest}
    >
      {children}
    </a>
  )
}

function Img({ alt = '', ...rest }: ComponentProps<'img'>) {
  return <img alt={alt} loading="lazy" decoding="async" className="rounded-lg" {...rest} />
}

export const mdxComponents: MDXComponents = {
  a: A,
  img: Img,
  pre: Pre,
}
