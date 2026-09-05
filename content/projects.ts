export type ProjectStatus = 'active' | 'maintained' | 'archived'

export type Project = {
  title: string
  description: string
  href: string
  repo?: string
  tech: string[]
  status: ProjectStatus
  /** Shown on the home page */
  featured?: boolean
}

export const projects: Project[] = [
  {
    title: 'LineupSmith',
    description:
      'Fair, league-legal youth-baseball fielding rotations with a rule-by-rule audit behind every plan. A live SaaS product with paying customers, built and run solo.',
    href: 'https://lineupsmith.com',
    tech: ['React 19', 'TanStack Start', 'Cloudflare Workers', 'Supabase', 'Stripe', 'PostHog'],
    status: 'active',
    featured: true,
  },
  {
    title: 'SVG My Route',
    description: 'Turn a Garmin FIT file into a downloadable SVG of the route.',
    href: 'https://art-my-run.pages.dev/',
    tech: ['Angular', 'Leaflet', 'Tailwind'],
    status: 'maintained',
    featured: true,
  },
  {
    title: 'PacePro',
    description: 'A pace calculator for running and cycling.',
    href: 'https://www.pacepro.app',
    tech: ['Vue', 'Nuxt'],
    status: 'maintained',
  },
  {
    title: 'Angular Jest Schematic',
    description:
      'Configures Angular workspaces to run unit tests with Jest. Around 356k downloads a year and 300+ GitHub stars.',
    href: 'https://github.com/briebug/jest-schematic',
    repo: 'https://github.com/briebug/jest-schematic',
    tech: ['Angular', 'Schematics', 'Jest'],
    status: 'maintained',
    featured: true,
  },
  {
    title: 'Angular Prettier Schematic',
    description:
      'Adds Prettier and a pre-commit hook for formatting staged files to an Angular project.',
    href: 'https://github.com/schuchard/prettier-schematic',
    repo: 'https://github.com/schuchard/prettier-schematic',
    tech: ['Angular', 'Schematics', 'Prettier'],
    status: 'maintained',
  },
  {
    title: 'RxJs Viz',
    description: 'An RxJS visualizer for tracing emissions over time.',
    href: 'https://rxjs-viz.vercel.app/',
    tech: ['Angular', 'RxJS'],
    status: 'archived',
  },
  {
    title: 'Web Wallpapers',
    description: 'A collection of mobile wallpapers for web frameworks.',
    href: 'https://github.com/schuchard/wallpapers',
    repo: 'https://github.com/schuchard/wallpapers',
    tech: ['Design'],
    status: 'archived',
  },
  {
    title: 'TAAP',
    description:
      'Type Assertion and Predicate. A 375-byte, zero-dependency TypeScript type-checking library that coerces unknown values.',
    href: 'https://github.com/schuchard/taap',
    repo: 'https://github.com/schuchard/taap',
    tech: ['TypeScript'],
    status: 'archived',
  },
  {
    title: 'Angular Feature Toggles',
    description:
      'Keep features on the main branch and decouple them from deployment. Control who sees what via URL, API, or local config.',
    href: 'https://github.com/schuchard/ng-feature-toggles',
    repo: 'https://github.com/schuchard/ng-feature-toggles',
    tech: ['Angular'],
    status: 'archived',
  },
]
