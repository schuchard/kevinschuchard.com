import { createFileRoute } from '@tanstack/react-router'
import { work } from '@content/work'
import { llmsFullTxt } from '@/lib/llms'
import { catalog } from '@/server/content'

/** Every Published Post as Markdown, for language models. Prerendered. */
export const Route = createFileRoute('/llms-full.txt')({
  server: {
    handlers: {
      GET: () =>
        new Response(llmsFullTxt({ posts: catalog.posts(), work }), {
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        }),
    },
  },
})
