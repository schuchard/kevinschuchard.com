import { createFileRoute, Link } from '@tanstack/react-router'
import { listTags } from '@/server/posts'
import { PageHead, Section } from '@/components/Page'
import { seo } from '@/lib/seo'

export const Route = createFileRoute('/tags/')({
  loader: () => listTags(),
  head: () => seo({ title: 'Tags', path: '/tags' }),
  component: TagsIndex,
})

function TagsIndex() {
  const tags = Route.useLoaderData()
  return (
    <main id="main" className="sg-wrap">
      <PageHead title="Tags" intro="Every topic on the blog, most written about first." />
      <Section id="sg-tags" title="Tags">
        <ol className="sg-rows rc-list is-plain is-compact">
          {tags.map((t) => (
            <li key={t.slug}>
              <div>
                <h3>
                  <Link to="/tags/$tag" params={{ tag: t.slug }}>
                    {t.tag}
                  </Link>
                </h3>
              </div>
              <span className="sg-meta rc-kind">{t.count}</span>
            </li>
          ))}
        </ol>
      </Section>
    </main>
  )
}
