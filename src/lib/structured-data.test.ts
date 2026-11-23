import { describe, expect, it } from 'vitest'
import { site } from '@content/site'
import { blogPostingLd, breadcrumbLd, ids, ldGraph, personLd } from './structured-data'

const post = {
  slug: '2023-06-24-nx-migration',
  title: 'Nx Commands',
  summary: 'Four flags',
  date: '2023-06-24T00:00:00.000Z',
  updated: null,
  tags: ['nx', 'git'],
  image: '/static/og/2023-06-24-nx-migration.png',
}

describe('structured data', () => {
  it('describes the Person with the current Briebug role and social profiles', () => {
    const person = personLd()
    expect(person['@id']).toBe(ids.person)
    expect(person.jobTitle).toBe('Director of Engineering')
    expect(person.worksFor).toEqual({ '@type': 'Organization', name: 'Briebug' })
    expect(person.sameAs).toContain(site.social.github)
  })

  it('links a BlogPosting to the Person and the WebSite, with absolute URLs', () => {
    const ld = blogPostingLd(post)
    expect(ld.url).toBe(`${site.url}/blog/${post.slug}`)
    expect(ld.image).toBe(`${site.url}${post.image}`)
    expect(ld.author).toMatchObject({ '@id': ids.person })
    expect(ld.isPartOf).toEqual({ '@id': ids.website })
    expect(ld.keywords).toBe('nx, git')
  })

  it('uses the publish date as the modified date until the Post is updated', () => {
    expect(blogPostingLd(post).dateModified).toBe(post.date)
    const updated = '2024-01-01T00:00:00.000Z'
    expect(blogPostingLd({ ...post, updated }).dateModified).toBe(updated)
  })

  it('numbers breadcrumbs from 1', () => {
    const ld = breadcrumbLd([
      { name: 'Home', path: '/' },
      { name: 'Writing', path: '/blog' },
    ])
    expect(ld.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${site.url}/` },
      { '@type': 'ListItem', position: 2, name: 'Writing', item: `${site.url}/blog` },
    ])
  })

  it('wraps nodes in one schema.org graph', () => {
    expect(ldGraph([personLd()])).toMatchObject({
      '@context': 'https://schema.org',
      '@graph': [{ '@type': 'Person' }],
    })
  })
})
