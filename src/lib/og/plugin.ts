import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import matter from 'gray-matter'
import type { Plugin } from 'vite'
import { renderCard, type CardInput } from './card.ts'

/**
 * Generates a share card for every Post at `/static/og/<slug>.png`.
 *
 * Build: the client build emits the PNGs as assets, so they ship with the static
 * files on any host. Dev: a middleware renders them on request.
 * Drafts get no card in the build, so their titles do not leak.
 */
export type OgPost = CardInput & { slug: string; draft: boolean; image: string | null }

const PREFIX = '/static/og/'

/** Every `.mdx` under `dir`, with the slug rule from content-collections.ts. */
export function readPosts(dir: string): OgPost[] {
  const files: string[] = []
  const walk = (d: string) => {
    for (const name of readdirSync(d)) {
      const path = join(d, name)
      if (statSync(path).isDirectory()) walk(path)
      else if (name.endsWith('.mdx')) files.push(path)
    }
  }
  walk(dir)
  return files.map((file) => {
    const { data } = matter(readFileSync(file, 'utf8'))
    const slug = relative(dir, file)
      .replace(/\.mdx$/, '')
      .replace(/\/index$/, '')
    return {
      slug,
      title: String(data.title),
      date: new Date(data.date).toISOString(),
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
      draft: data.draft === true,
      image: typeof data.image === 'string' ? data.image : null,
    }
  })
}

/** Posts that need a generated card: Published (in the build), without their own image. */
export function postsNeedingCards(posts: readonly OgPost[], includeDrafts: boolean) {
  return posts.filter((p) => (includeDrafts || !p.draft) && !p.image)
}

export function ogImages(options: { contentDir: string }): Plugin {
  return {
    name: 'site:og-images',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0] ?? ''
        if (!url.startsWith(PREFIX) || !url.endsWith('.png')) return next()
        const slug = url.slice(PREFIX.length, -'.png'.length)
        const post = readPosts(options.contentDir).find((p) => p.slug === slug)
        if (!post) return next()
        try {
          res.setHeader('Content-Type', 'image/png')
          res.end(await renderCard(post))
        } catch (error) {
          next(error)
        }
      })
    },
    // Only the client build writes the static files the host serves.
    applyToEnvironment: (env) => env.name === 'client',
    async generateBundle() {
      if (this.environment.mode !== 'build') return
      const posts = postsNeedingCards(readPosts(options.contentDir), false)
      for (const post of posts) {
        this.emitFile({
          type: 'asset',
          fileName: `${PREFIX.slice(1)}${post.slug}.png`,
          source: await renderCard(post),
        })
      }
    },
  }
}
