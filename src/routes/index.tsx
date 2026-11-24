import { useMemo } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { projects } from '@content/projects'
import { talks } from '@content/speaking'
import { work } from '@content/work'
import { listPosts } from '@/server/posts'
import { avatarPreload, HERO_AVATAR_SIZES } from '@/components/Avatar'
import { Hero } from '@/components/Hero'
import { Hairline, parseHairlineSearch, type HairlineSearch } from '@/hairline'
import { Timeline } from '@/components/Timeline'
import { buildTimeline, parseTimelineView, type TimelineView } from '@/lib/timeline'
import { seo } from '@/lib/seo'
import { personLd, websiteLd } from '@/lib/structured-data'

export const Route = createFileRoute('/')({
  // `?show=` picks what the Timeline lists. No value means everything.
  // `play` opens Hairline, the game in the rule; the address bar shows /play-hairline.
  // `course` is a shared Hairline course.
  validateSearch: (search: Record<string, unknown>): { show?: TimelineView } & HairlineSearch => ({
    show: parseTimelineView(search.show),
    ...parseHairlineSearch(search),
  }),
  loader: () => listPosts(),
  head: () => {
    const head = seo({ path: '/', jsonLd: [websiteLd(), personLd()] })
    return { ...head, links: [...head.links, avatarPreload(HERO_AVATAR_SIZES)] }
  },
  component: Home,
})

function Home() {
  const posts = Route.useLoaderData()
  const entries = useMemo(() => buildTimeline({ work, projects, talks, posts }), [posts])
  return (
    <main id="main" className="sg-wrap">
      <Hero />
      <Hairline />
      <Timeline entries={entries} />
    </main>
  )
}
