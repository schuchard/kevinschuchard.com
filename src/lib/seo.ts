import { site } from '@content/site'
import { ldGraph, type LdNode } from '@/lib/structured-data'

type SeoInput = {
  title?: string
  description?: string
  path: string
  image?: string
  /** Alt text for the share image. Defaults to the page title. */
  imageAlt?: string
  imageSize?: { width: number; height: number }
  type?: 'website' | 'article'
  publishedTime?: string
  modifiedTime?: string
  tags?: readonly string[]
  canonicalUrl?: string
  /** schema.org nodes for this page, emitted as one JSON-LD `@graph`. */
  jsonLd?: readonly LdNode[]
}

/**
 * The share image for a Post: its own `image` from frontmatter, or the card the
 * build generates at `/static/og/<slug>.png` (see `src/lib/og`).
 */
export function postImage(post: { slug: string; image: string | null }) {
  return post.image ?? `/static/og/${post.slug}.png`
}

/**
 * Router core renders `{ 'script:ld+json': … }` as a JSON-LD script with `<` and `&`
 * escaped, but the React adapter types `meta` as `<meta>` attributes only.
 */
const ldMeta = (nodes: readonly LdNode[]) =>
  ({ 'script:ld+json': ldGraph(nodes) }) as unknown as Record<string, string>

/** Share images are 1200×630: the default image and the generated Post images. */
const IMAGE_SIZE = { width: 1200, height: 630 }

export function seo({
  title,
  description = site.description,
  path,
  image = site.images.ogDefault,
  imageAlt,
  imageSize = IMAGE_SIZE,
  type = 'website',
  publishedTime,
  modifiedTime,
  tags = [],
  canonicalUrl,
  jsonLd,
}: SeoInput) {
  const fullTitle = title ? `${title} · ${site.name}` : site.title
  const url = `${site.url}${path}`
  const imageUrl = image.startsWith('http') ? image : `${site.url}${image}`
  const alt = imageAlt ?? title ?? site.title

  const meta: Array<Record<string, string>> = [
    { title: fullTitle },
    { name: 'description', content: description },
    { property: 'og:title', content: title ?? site.title },
    { property: 'og:description', content: description },
    { property: 'og:type', content: type },
    { property: 'og:url', content: url },
    { property: 'og:site_name', content: site.name },
    { property: 'og:locale', content: site.locale.replace('-', '_') },
    { property: 'og:image', content: imageUrl },
    { property: 'og:image:width', content: String(imageSize.width) },
    { property: 'og:image:height', content: String(imageSize.height) },
    { property: 'og:image:alt', content: alt },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:site', content: site.social.twitterHandle },
    { name: 'twitter:creator', content: site.social.twitterHandle },
    { name: 'twitter:title', content: title ?? site.title },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image', content: imageUrl },
    { name: 'twitter:image:alt', content: alt },
  ]
  if (type === 'article') {
    meta.push({ property: 'article:author', content: `${site.url}/about` })
    if (publishedTime) meta.push({ property: 'article:published_time', content: publishedTime })
    if (modifiedTime) meta.push({ property: 'article:modified_time', content: modifiedTime })
    // TanStack keeps one meta per `property`, so only the first Tag fits; JSON-LD carries them all.
    if (tags[0]) meta.push({ property: 'article:tag', content: tags[0] })
  }
  if (jsonLd?.length) meta.push(ldMeta(jsonLd))

  return {
    meta,
    links: [{ rel: 'canonical', href: canonicalUrl ?? url }],
  }
}
