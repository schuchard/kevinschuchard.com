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
  return (
    <main id="main" className="container-wide py-8">
      <PageHeader title="Projects" lede="Products, open source, and experiments, newest first." />
      <div className="grid gap-4 sm:grid-cols-2">
        {projects.map((p) => (
          <ProjectCard key={p.title} project={p} />
        ))}
      </div>
    </main>
  )
}
