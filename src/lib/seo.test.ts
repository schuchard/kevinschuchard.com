import { describe, expect, it } from 'vitest'
import { site } from '@content/site'
import { postImage, seo } from './seo'
import { personLd } from './structured-data'

const metaValue = (head: ReturnType<typeof seo>, key: string) =>
  (head.meta as Array<Record<string, unknown>>).find((m) => m.property === key || m.name === key)
    ?.content

describe('seo', () => {
  it('uses the generated card unless the Post sets its own image', () => {
    expect(postImage({ slug: 'a-post', image: null })).toBe('/static/og/a-post.png')
    expect(postImage({ slug: 'a-post', image: '/static/x.png' })).toBe('/static/x.png')
  })

  it('adds the share image alt text, creator, and locale', () => {
    const head = seo({ title: 'Writing', path: '/blog' })
    expect(metaValue(head, 'og:image:alt')).toBe('Writing')
    expect(metaValue(head, 'twitter:creator')).toBe(site.social.twitterHandle)
    expect(metaValue(head, 'og:locale')).toBe('en_US')
  })

  it('adds article meta only to articles', () => {
    const article = seo({ path: '/blog/x', type: 'article', tags: ['nx'] })
    expect(metaValue(article, 'article:author')).toBe(`${site.url}/about`)
    expect(metaValue(article, 'article:tag')).toBe('nx')
    expect(metaValue(seo({ path: '/' }), 'article:author')).toBeUndefined()
  })

  it('emits JSON-LD only when the page has nodes', () => {
    const hasLd = (head: ReturnType<typeof seo>) => head.meta.some((m) => 'script:ld+json' in m)
    expect(hasLd(seo({ path: '/' }))).toBe(false)
    expect(hasLd(seo({ path: '/', jsonLd: [personLd()] }))).toBe(true)
  })
})
