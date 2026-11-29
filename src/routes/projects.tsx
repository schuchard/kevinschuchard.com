import { createFileRoute } from '@tanstack/react-router'
import { projects } from '@content/projects'
import { SiteLink } from '@/components/SiteLink'
import { PageHead, Section } from '@/components/Page'
import { shortDate } from '@/lib/date'
import { seo } from '@/lib/seo'

export const Route = createFileRoute('/projects')({
  head: () => seo({ title: 'Projects', path: '/projects' }),
  component: Projects,
})

function Projects() {
  return (
    <main id="main" className="sg-wrap">
      <PageHead title="Projects" intro="Products, open source, and experiments." />
      <Section id="sg-projects" title="Projects">
        <ol className="sg-rows rc-list rc-named">
          {projects.map((p) => (
            <li key={p.title}>
              <time dateTime={p.created}>{shortDate(`${p.created}-01`, 'month')}</time>
              <div>
                <h3>
                  <SiteLink href={p.href}>{p.title}</SiteLink>
                </h3>
                <p>{p.description}</p>
              </div>
              <span className="sg-meta">{p.tech.join(', ')}</span>
            </li>
          ))}
        </ol>
      </Section>
    </main>
  )
}
