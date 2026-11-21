import { createFileRoute } from '@tanstack/react-router'
import { site } from '@content/site'
import { catalog } from '@/server/content'

const staticPaths = ['/', '/blog', '/notes', '/tags', '/projects', '/speaking', '/about']

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: () => {
        const { lastUpdated, posts, notes, tags } = catalog.sitemap()
        const entries: Array<{ loc: string; lastmod?: string }> = [
          ...staticPaths.map((path) => ({ loc: path, lastmod: lastUpdated })),
          ...posts.map((p) => ({ loc: `/blog/${p.slug}`, lastmod: p.lastmod })),
          ...tags.map((t) => ({ loc: `/tags/${t}` })),
          ...notes.map((n) => ({ loc: `/notes/${n.slug}`, lastmod: n.lastmod })),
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
