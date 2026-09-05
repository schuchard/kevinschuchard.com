import { createFileRoute } from '@tanstack/react-router'
import { site } from '@content/site'

export const Route = createFileRoute('/rss.xml')({
  server: {
    handlers: {
      GET: () => {
        const xml = `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0"><channel><title>${site.title}</title><link>${site.url}</link><description>${site.description}</description></channel></rss>`
        return new Response(xml, {
          headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
        })
      },
    },
  },
})
