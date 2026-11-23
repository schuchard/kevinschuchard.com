export const site = {
  name: 'Kevin Schuchard',
  title: 'Kevin Schuchard',
  description:
    'Kevin Schuchard leads engineering teams and shapes how they work: the platforms they build on, the standards they hold to, and how they build with AI.',
  url: 'https://www.kevinschuchard.com',
  repo: 'https://github.com/schuchard/kevinschuchard.com',
  locale: 'en-US',
  author: {
    name: 'Kevin Schuchard',
    email: 'schuchard.kevin@gmail.com',
    avatar: '/static/images/avatar.jpeg',
  },
  social: {
    github: 'https://github.com/schuchard',
    linkedin: 'https://www.linkedin.com/in/kevinschuchard/',
    twitter: 'https://x.com/KevinSchuchard',
    twitterHandle: '@KevinSchuchard',
  },
  images: {
    ogDefault: '/static/images/og-default.png',
    logo: '/static/images/logo.png',
  },
} as const

export const navLinks = [
  { to: '/blog', label: 'Writing' },
  { to: '/projects', label: 'Projects' },
  { to: '/speaking', label: 'Speaking' },
  { to: '/about', label: 'About' },
] as const
