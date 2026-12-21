export type Project = {
  title: string
  description: string
  /** The project's site, or a path ("/play-snowline") for a page on this site. */
  href: string
  repo?: string
  tech: string[]
  /** YYYY-MM the repository was created; projects list newest first */
  created: string
  /** Shown on the home page */
  featured?: boolean
}

export const sleighhaven = {
  title: 'Sleighhaven',
  description:
    'Fly Santa’s sleigh under the northern lights and light up homes with each delivery.',
  href: '/projects/sleighhaven',
  tech: ['Godot', 'GDScript'],
  created: '2026-12',
} satisfies Project

export const sunlitOasis = {
  title: 'Sunlit Oasis',
  description:
    'Fly solo or ride a winged lion through a desert valley, then dive into Mirror Lake.',
  href: '/projects/sunlit-oasis',
  tech: ['Godot', 'GDScript'],
  created: '2026-12',
} satisfies Project

const unsorted: Project[] = [
  {
    title: 'Rova',
    description:
      'My Garmin archive. Explore a ride, run or hike alongside its elevation, pace and heart rate.',
    href: '/projects/rova',
    tech: ['TanStack Start', 'DuckDB', 'Parquet', 'Cloudflare R2'],
    created: '2026-12',
  },
  sleighhaven,
  sunlitOasis,
  {
    title: 'Snow Line',
    description:
      'A one-button skiing game. Time the slope and find the flow. A new course every day.',
    href: '/play-snowline',
    tech: ['React 19', 'Canvas', 'Web Audio', 'TypeScript'],
    created: '2026-11',
  },
  {
    title: 'LineupSmith',
    description:
      'Fair, league-legal youth-baseball fielding rotations with a rule-by-rule audit behind every plan. A live SaaS product, built and run solo.',
    href: 'https://lineupsmith.com',
    tech: ['React 19', 'TanStack Start', 'Cloudflare Workers', 'Supabase', 'Stripe', 'PostHog'],
    created: '2026-05', // first commit 2026-05-25 (private repo)
    featured: true,
  },
  {
    title: 'Contour',
    description:
      'Turn a Garmin FIT or GPX activity into styled route art: shape the line, overlay a photo, and add your stats.',
    href: 'https://mycontour.vercel.app/',
    tech: ['Angular', 'Leaflet', 'Tailwind'],
    created: '2024-04',
    featured: true,
  },
  {
    title: 'Web Wallpapers',
    description: 'A collection of mobile wallpapers for web frameworks.',
    href: 'https://github.com/schuchard/wallpapers',
    repo: 'https://github.com/schuchard/wallpapers',
    tech: ['Design'],
    created: '2023-06',
  },
  {
    title: 'PacePro',
    description: 'A pace calculator for running and cycling.',
    href: 'https://www.pacepro.app',
    tech: ['Vue', 'Nuxt'],
    created: '2022-07',
  },
  {
    title: 'RxJs Viz',
    description: 'An RxJS visualizer for tracing emissions over time.',
    href: 'https://rxjs-viz.vercel.app/',
    tech: ['Angular', 'RxJS'],
    created: '2021-04',
  },
  {
    title: 'TAAP',
    description:
      'Type Assertion and Predicate. A 375-byte, zero-dependency TypeScript type-checking library that coerces unknown values.',
    href: 'https://github.com/schuchard/taap',
    repo: 'https://github.com/schuchard/taap',
    tech: ['TypeScript'],
    created: '2020-07',
  },
  {
    title: 'Angular Feature Toggles',
    description:
      'Keep features on the main branch and decouple them from deployment. Control who sees what via URL, API, or local config.',
    href: 'https://github.com/schuchard/ng-feature-toggles',
    repo: 'https://github.com/schuchard/ng-feature-toggles',
    tech: ['Angular'],
    created: '2019-10',
  },
  {
    title: 'Angular Jest Schematic',
    description:
      'Configures Angular workspaces to run unit tests with Jest. Hundreds of thousands of downloads a year and 300+ GitHub stars.',
    href: 'https://github.com/briebug/jest-schematic',
    repo: 'https://github.com/briebug/jest-schematic',
    tech: ['Angular', 'Schematics', 'Jest'],
    created: '2018-09',
    featured: true,
  },
  {
    title: 'Angular Prettier Schematic',
    description:
      'Adds Prettier and a pre-commit hook for formatting staged files to an Angular project.',
    href: 'https://github.com/schuchard/prettier-schematic',
    repo: 'https://github.com/schuchard/prettier-schematic',
    tech: ['Angular', 'Schematics', 'Prettier'],
    created: '2018-06',
  },
]

export const projects: Project[] = [...unsorted].sort((a, b) => b.created.localeCompare(a.created))
