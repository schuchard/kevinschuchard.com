import { site } from '@content/site'
import { work } from '@content/work'

/**
 * schema.org JSON-LD for search engines and answer engines. Each page puts its
 * nodes in one `@graph`; nodes refer to each other by `@id`, so the Person and
 * the WebSite are described once and linked from every Post.
 */
export type LdNode = { '@type': string; [key: string]: unknown }

const abs = (path: string) => (path.startsWith('http') ? path : `${site.url}${path}`)

export const ids = {
  person: `${site.url}/#person`,
  website: `${site.url}/#website`,
} as const

/** The current role is the newest Briebug role that has not ended. */
const currentRole = work.find((w) => !w.until && !w.client)

export function personLd(): LdNode {
  return {
    '@type': 'Person',
    '@id': ids.person,
    name: site.author.name,
    url: site.url,
    image: abs(site.author.avatar),
    description: site.description,
    ...(currentRole && {
      jobTitle: currentRole.title,
      worksFor: { '@type': 'Organization', name: currentRole.org },
    }),
    sameAs: [site.social.github, site.social.linkedin, site.social.twitter],
  }
}

export function websiteLd(): LdNode {
  return {
    '@type': 'WebSite',
    '@id': ids.website,
    url: site.url,
    name: site.name,
    description: site.description,
    inLanguage: site.locale,
    publisher: { '@id': ids.person },
  }
}

/** The About page is a ProfilePage whose main entity is the Person. */
export function profilePageLd(path: string): LdNode {
  return {
    '@type': 'ProfilePage',
    url: abs(path),
    isPartOf: { '@id': ids.website },
    mainEntity: { '@id': ids.person },
  }
}

export type BlogPostingInput = {
  slug: string
  title: string
  summary: string
  date: string
  updated: string | null
  tags: readonly string[]
  image: string
}

export function blogPostingLd(post: BlogPostingInput): LdNode {
  const url = `${site.url}/blog/${post.slug}`
  return {
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    headline: post.title,
    description: post.summary,
    url,
    mainEntityOfPage: url,
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    image: abs(post.image),
    inLanguage: site.locale,
    keywords: post.tags.join(', '),
    author: { '@id': ids.person, name: site.author.name, url: site.url },
    publisher: { '@id': ids.person },
    isPartOf: { '@id': ids.website },
  }
}

export function breadcrumbLd(items: ReadonlyArray<{ name: string; path: string }>): LdNode {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: abs(item.path),
    })),
  }
}

/** One JSON-LD document for the page. */
export function ldGraph(nodes: readonly LdNode[]) {
  return { '@context': 'https://schema.org', '@graph': nodes }
}
