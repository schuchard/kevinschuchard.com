export const site = {
  name: 'Kevin Schuchard',
  title: 'Kevin Schuchard',
  role: 'Director of Engineering',
  intro:
    'I build engineering teams, help engineers grow into leaders, and still ship production code.',
  description:
    'Kevin Schuchard is a Director of Engineering at Briebug. He develops engineering leaders and focuses on developer experience and AI-native development.',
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
