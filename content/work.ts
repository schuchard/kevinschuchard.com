/**
 * Roles and client engagements, newest first. The home page Timeline lists them
 * with the Posts, Projects, and Talks.
 *
 * Every line traces to the resume. The site is the stable public summary: titles
 * are the official ones without "Enterprise", and each line names the domain, not
 * a metric or a claim. The resume and LinkedIn carry those and change per
 * application, so this list does not need to change with them. Public rules: no
 * headcounts, no costs, no ITAR.
 *
 * One employer since 2015: Briebug. Every client engagement was a Briebug
 * contract, so the Timeline labels it "Briebug client". The rows then read as one
 * career at one company, not as a string of short jobs.
 */
export type WorkEntry = {
  title: string
  org: string
  /** The work was a Briebug contract for this client. */
  client?: boolean
  href?: string
  /** YYYY-MM the role started. */
  from: string
  /** YYYY-MM the role ended. Absent means current. */
  until?: string
  /** Replaces "org, years" in the right column. */
  detail?: string
  summary?: string
}

export const work: WorkEntry[] = [
  {
    title: 'Director of Engineering',
    org: 'Briebug',
    from: '2020-10',
    summary:
      'Lead engineering strategy, hiring, and AI-first development, and grow engineers into leads and managers.',
  },
  {
    title: 'Lead Software Engineer',
    org: 'SiriusXM',
    client: true,
    from: '2023-06',
    until: '2025-12',
    summary: 'Identity and login for the subscriber account platform.',
  },
  {
    title: 'Lead Software Engineer',
    org: 'Maxar (now Vantor)',
    client: true,
    from: '2018-10',
    until: '2020-10',
    summary: 'Front-end architecture for satellite mission control software.',
  },
  {
    title: 'Senior Software Engineer',
    org: 'FedEx',
    client: true,
    from: '2018-08',
    until: '2018-10',
    summary: 'Modernized the build and testing of an Angular application.',
  },
  {
    title: 'Senior Software Engineer',
    org: 'MapQuest',
    client: true,
    from: '2016-05',
    until: '2018-05',
    summary: 'The consumer web platform, from the account system to revenue features.',
  },
  {
    title: 'Software Engineer',
    org: 'Briebug',
    from: '2015-06',
    until: '2016-05',
    summary: 'Joined Briebug, a software engineering consultancy, as an intern.',
    // The title ended in 2016, the employment did not: no end year here.
    detail: 'Briebug, joined 2015',
  },
]
