import { createFileRoute } from '@tanstack/react-router'
import { allNotes, allPosts } from 'content-collections'
import { site } from '@content/site'
import { tagSlug } from '@/lib/tags'

const staticPaths = ['/', '/blog', '/notes', '/tags', '/projects', '/speaking', '/about']

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: () => {
        const posts = allPosts.filter((p) => !p.draft)
        const tags = [...new Set(posts.flatMap((p) => p.tags.map(tagSlug)))]
        const latest = posts
          .map((p) => p.updated ?? p.date)
          .sort()
          .at(-1)
        const entries: Array<{ loc: string; lastmod?: string }> = [
          ...staticPaths.map((path) => ({ loc: path, lastmod: latest })),
          ...posts.map((p) => ({ loc: `/blog/${p.slug}`, lastmod: p.updated ?? p.date })),
          ...tags.map((t) => ({ loc: `/tags/${t}` })),
          ...allNotes
            .filter((n) => !n.draft)
            .map((n) => ({ loc: `/notes/${n.slug}`, lastmod: n.date })),
        ]
        const xml = `<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (e) =>
      `  <url><loc>${site.url}${e.loc}</loc>${e.lastmod ? `<lastmod>${e.lastmod.slice(0, 10)}</lastmod>` : ''}</url>`
  )
  .join('\n')}
</urlset>
`
        return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
      },
    },
  },
})
