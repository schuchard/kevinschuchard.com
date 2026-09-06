import { createFileRoute, redirect } from '@tanstack/react-router'

/** The blog no longer paginates. */
export const Route = createFileRoute('/blog_/page/$page')({
  beforeLoad: () => {
    throw redirect({ to: '/blog', statusCode: 301 })
  },
})
