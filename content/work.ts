export type Role = {
  title: string
  org: string
  /** Client engagement, when the role was through Briebug */
  client?: string
  start: string
  end?: string
  summary: string
}

/** Career timeline shown on the About page, newest first. */
export const roles: Role[] = [
  {
    title: 'Director of Engineering',
    org: 'Briebug',
    start: '2020-10',
    summary:
      'Second-in-command to the CEO. Scaled the engineering organization from 19 to 44 in twelve months, then led it through a senior engineering manager and three lead developers. Wrote the company-wide AI-assisted development standards, architected the Nx monorepo and CI the organization ships through, and still ship production code on ReachWell.',
  },
  {
    title: 'Lead Enterprise Software Engineer',
    org: 'Briebug',
    client: 'SiriusXM',
    start: '2023-06',
    end: '2025-12',
    summary:
      'Partnered on the rearchitecture of the Account Center domain, shipped login and one-time-password flows, and built checkout and upsell experiences for the subscriber platform.',
  },
  {
    title: 'Lead Enterprise Software Engineer',
    org: 'Briebug',
    client: 'DigitalGlobe / Maxar',
    start: '2018-10',
    end: '2020-10',
    summary:
      'Lead front-end architect for a satellite command-and-control platform over live telemetry. Founded the contact plan generation platform and maintained DG-UI, the shared component library.',
  },
  {
    title: 'Sr. Enterprise Software Engineer',
    org: 'Briebug',
    client: 'FedEx',
    start: '2018-08',
    end: '2018-10',
    summary:
      'Replaced an 800-line custom webpack build with the standard CLI build: production build time down 55%, initial payload down 41%.',
  },
  {
    title: 'Sr. Enterprise Software Engineer',
    org: 'Briebug',
    client: 'MapQuest',
    start: '2016-05',
    end: '2018-05',
    summary:
      'Modernized the consumer web platform serving tens of millions of monthly page views, shipped revenue surfaces across search and maps, and led the GDPR-driven account system migration from Ruby to Node and Postgres.',
  },
  {
    title: 'Enterprise Software Engineer',
    org: 'Briebug',
    start: '2015-06',
    end: '2016-05',
    summary:
      'Client and internal applications across mobile, server-rendered, and single-page architectures.',
  },
]

export const highlights = [
  { label: 'Engineers led at peak', value: '44' },
  { label: 'Monorepo projects', value: '242' },
  { label: 'CI wall-clock cut', value: '59%' },
  { label: 'Schematic downloads / yr', value: '350k+' },
]
