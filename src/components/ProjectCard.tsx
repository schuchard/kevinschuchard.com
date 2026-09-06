import type { Project } from '@content/projects'
import { ExternalLink } from './ExternalLink'

export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="group relative flex h-full flex-col rounded-xl border border-border bg-bg p-5 transition-colors hover:border-accent">
      <h3 className="text-lg font-semibold tracking-tight">
        <ExternalLink href={project.href} className="group-hover:text-accent">
          <span className="absolute inset-0" aria-hidden="true" />
          {project.title}
        </ExternalLink>
      </h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-fg-muted">{project.description}</p>
      <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Built with">
        {project.tech.map((t) => (
          <li
            key={t}
            className="rounded-md border border-border px-1.5 py-0.5 font-mono text-[11px] text-fg-muted"
          >
            {t}
          </li>
        ))}
      </ul>
    </article>
  )
}
