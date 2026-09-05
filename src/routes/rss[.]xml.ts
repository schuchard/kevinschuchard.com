import { createFileRoute } from '@tanstack/react-router'
import { allPosts } from 'content-collections'
import { site } from '@content/site'
import { escapeXml } from '@/lib/xml'

export const Route = createFileRoute('/rss.xml')({
  server: {
    handlers: {
      GET: () => {
        const posts = allPosts.filter((p) => !p.draft).sort((a, b) => b.date.localeCompare(a.date))
        const items = posts
          .map(
            (p) => `    <item>
      <guid>${site.url}/blog/${p.slug}</guid>
      <title>${escapeXml(p.title)}</title>
      <link>${site.url}/blog/${p.slug}</link>
      <description>${escapeXml(p.summary)}</description>
      <pubDate>${new Date(p.date).toUTCString()}</pubDate>
      <author>${site.author.email} (${escapeXml(site.author.name)})</author>
${p.tags.map((t) => `      <category>${escapeXml(t)}</category>`).join('\n')}
    </item>`
          )
          .join('\n')
        const lastBuild = posts[0]
          ? new Date(posts[0].date).toUTCString()
          : new Date().toUTCString()
        const xml = `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(site.title)}</title>
    <link>${site.url}/blog</link>
    <description>${escapeXml(site.description)}</description>
    <language>${site.locale.toLowerCase()}</language>
    <managingEditor>${site.author.email} (${escapeXml(site.author.name)})</managingEditor>
    <webMaster>${site.author.email} (${escapeXml(site.author.name)})</webMaster>
    <lastBuildDate>${lastBuild}</lastBuildDate>
    <atom:link href="${site.url}/rss.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`
        return new Response(xml, {
          headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
        })
      },
    },
  },
})
