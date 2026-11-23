import { createFileRoute } from '@tanstack/react-router'
import { projects } from '@content/projects'
import { talks } from '@content/speaking'
import { work } from '@content/work'
import { llmsTxt } from '@/lib/llms'
import { catalog } from '@/server/content'

/** The site index for language models (https://llmstxt.org). Prerendered. */
export const Route = createFileRoute('/llms.txt')({
  server: {
    handlers: {
      GET: () =>
        new Response(llmsTxt({ posts: catalog.posts(), projects, talks, work }), {
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        }),
    },
  },
})
