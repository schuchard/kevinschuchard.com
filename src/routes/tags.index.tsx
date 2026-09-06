import { createFileRoute } from '@tanstack/react-router'
import { listTags } from '@/server/posts'
import { PageHeader } from '@/components/PageHeader'
import { TagPill } from '@/components/TagPill'
import { seo } from '@/lib/seo'

export const Route = createFileRoute('/tags/')({
  loader: () => listTags(),
  head: () => seo({ title: 'Tags', path: '/tags' }),
  component: TagsIndex,
})

function TagsIndex() {
  const tags = Route.useLoaderData()
  return (
    <main id="main" className="container-wide py-8">
      <PageHeader title="Tags" lede="Every topic on the blog, most written about first." />
      <div className="flex flex-wrap gap-2">
        {tags.map((t) => (
          <TagPill key={t.slug} tag={t.tag} count={t.count} />
        ))}
      </div>
    </main>
  )
}
