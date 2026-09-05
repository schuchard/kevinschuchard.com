import type { Project } from '@content/projects'

const statusLabel: Record<Project['status'], string> = {
  active: 'Active',
  maintained: 'Maintained',
  archived: 'Archived',
}

export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="group relative flex h-full flex-col rounded-xl border border-border bg-bg p-5 transition-colors hover:border-accent">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-semibold tracking-tight">
          <a href={project.href} rel="noopener noreferrer" className="group-hover:text-accent">
            <span className="absolute inset-0" aria-hidden="true" />
            {project.title}
          </a>
        </h3>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium tracking-wide uppercase ${
            project.status === 'active'
              ? 'bg-accent-soft text-accent'
              : 'bg-bg-subtle text-fg-muted'
          }`}
        >
          {statusLabel[project.status]}
        </span>
      </div>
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
