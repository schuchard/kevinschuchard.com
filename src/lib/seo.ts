import { site } from '@content/site'

interface SeoInput {
  title?: string
  description?: string
  path: string
  image?: string
  type?: 'website' | 'article'
  publishedTime?: string
  modifiedTime?: string
  canonicalUrl?: string
}

export function seo({
  title,
  description = site.description,
  path,
  image = site.images.ogDefault,
  type = 'website',
  publishedTime,
  modifiedTime,
  canonicalUrl,
}: SeoInput) {
  const fullTitle = title ? `${title} · ${site.name}` : site.title
  const url = `${site.url}${path}`
  const imageUrl = image.startsWith('http') ? image : `${site.url}${image}`

  const meta: Array<Record<string, string>> = [
    { title: fullTitle },
    { name: 'description', content: description },
    { property: 'og:title', content: title ?? site.title },
    { property: 'og:description', content: description },
    { property: 'og:type', content: type },
    { property: 'og:url', content: url },
    { property: 'og:site_name', content: site.name },
    { property: 'og:image', content: imageUrl },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:site', content: site.social.twitterHandle },
    { name: 'twitter:title', content: title ?? site.title },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image', content: imageUrl },
  ]
  if (publishedTime) meta.push({ property: 'article:published_time', content: publishedTime })
  if (modifiedTime) meta.push({ property: 'article:modified_time', content: modifiedTime })

  return {
    meta,
    links: [{ rel: 'canonical', href: canonicalUrl ?? url }],
  }
}
