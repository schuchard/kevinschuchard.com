export const site = {
  name: 'Kevin Schuchard',
  title: 'Kevin Schuchard',
  tagline: 'Director of Engineering · Web Platform & AI-Native Delivery',
  description:
    'Writing on web engineering, team leadership, Angular, Nx, and TypeScript by Kevin Schuchard, Director of Engineering at Briebug.',
  url: 'https://www.kevinschuchard.com',
  repo: 'https://github.com/schuchard/kevinschuchard.com',
  locale: 'en-US',
  author: {
    name: 'Kevin Schuchard',
    email: 'schuchard.kevin@gmail.com',
    avatar: '/static/images/avatar.jpeg',
    occupation: 'Director of Engineering',
    company: 'Briebug',
    companyUrl: 'https://briebug.com',
  },
  social: {
    github: 'https://github.com/schuchard',
    linkedin: 'https://www.linkedin.com/in/kevinschuchard/',
    twitter: 'https://twitter.com/KevinSchuchard',
    twitterHandle: '@KevinSchuchard',
  },
  images: {
    ogDefault: '/static/images/twitter-card.png',
    logo: '/static/images/logo.png',
  },
  newsletter: {
    beehiivEmbed: 'https://embeds.beehiiv.com/6206fa8c-f9ea-411d-9d08-70203214905c?slim=true',
  },
} as const

export const navLinks = [
  { to: '/blog', label: 'Blog' },
  { to: '/projects', label: 'Projects' },
  { to: '/speaking', label: 'Speaking' },
  { to: '/about', label: 'About' },
] as const
