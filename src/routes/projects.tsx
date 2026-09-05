import { createFileRoute } from '@tanstack/react-router'
import { projects } from '@content/projects'
import { PageHeader } from '@/components/PageHeader'
import { ProjectCard } from '@/components/ProjectCard'
import { seo } from '@/lib/seo'

export const Route = createFileRoute('/projects')({
  head: () => seo({ title: 'Projects', path: '/projects' }),
  component: Projects,
})

function Projects() {
  const current = projects.filter((p) => p.status !== 'archived')
  const archived = projects.filter((p) => p.status === 'archived')
  return (
    <main id="main" className="container-wide py-8">
      <PageHeader
        title="Projects"
        lede="Products I run, open source I maintain, and experiments I have moved on from."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {current.map((p) => (
          <ProjectCard key={p.title} project={p} />
        ))}
      </div>
      {archived.length > 0 && (
        <section className="mt-16" aria-labelledby="archived">
          <h2
            id="archived"
            className="mb-6 text-sm font-semibold tracking-widest text-fg-muted uppercase"
          >
            Archived
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {archived.map((p) => (
              <ProjectCard key={p.title} project={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
