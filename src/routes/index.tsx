import { createFileRoute, Link } from '@tanstack/react-router'
import { site } from '@content/site'
import { projects } from '@content/projects'
import { talks } from '@content/speaking'
import { listPosts } from '@/server/posts'
import { PostList } from '@/components/PostList'
import { ProjectCard } from '@/components/ProjectCard'
import { TalkItem } from '@/components/TalkItem'
import { SectionHeading } from '@/components/SectionHeading'
import { Newsletter } from '@/components/Newsletter'
import { ExternalLink } from '@/components/ExternalLink'
import { seo } from '@/lib/seo'

const RECENT_POSTS = 5
const RECENT_TALKS = 3

export const Route = createFileRoute('/')({
  loader: async () => ({ posts: (await listPosts()).slice(0, RECENT_POSTS) }),
  head: () => seo({ path: '/' }),
  component: Home,
})

function Home() {
  const { posts } = Route.useLoaderData()
  const featured = projects.filter((p) => p.featured).slice(0, 3)
  const recentTalks = [...talks].sort((a, b) => b.date.localeCompare(a.date)).slice(0, RECENT_TALKS)

  return (
    <main id="main" className="container-wide">
      <section className="py-12 sm:py-20">
        <div className="flex flex-col-reverse items-start gap-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wide text-accent">
              {site.author.occupation} · {site.author.company}
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-balance sm:text-6xl">
              Hi, I&apos;m Kevin.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-fg-muted">
              I lead engineering at{' '}
              <ExternalLink
                href={site.author.companyUrl}
                className="font-medium text-fg hover:text-accent"
              >
                Briebug
              </ExternalLink>{' '}
              and keep my hands in the code. I write about web platforms, developer tooling, and
              leading teams, and I build{' '}
              <ExternalLink
                href="https://lineupsmith.com"
                className="font-medium text-fg hover:text-accent"
              >
                LineupSmith
              </ExternalLink>{' '}
              on the side.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/blog"
                className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
              >
                Read the blog
              </Link>
              <Link
                to="/about"
                className="rounded-md border border-border px-4 py-2 text-sm font-medium transition-colors hover:border-accent hover:text-accent"
              >
                About me
              </Link>
              <ExternalLink
                href={site.social.github}
                className="px-2 py-2 text-sm font-medium text-fg-muted hover:text-fg"
              >
                GitHub
              </ExternalLink>
              <ExternalLink
                href={site.social.linkedin}
                className="px-2 py-2 text-sm font-medium text-fg-muted hover:text-fg"
              >
                LinkedIn
              </ExternalLink>
            </div>
          </div>
          <img
            src={site.author.avatar}
            alt=""
            width="160"
            height="160"
            className="h-28 w-28 rounded-full border border-border object-cover sm:h-40 sm:w-40"
          />
        </div>
      </section>

      <section className="py-10" aria-labelledby="recent-writing">
        <SectionHeading title="Recent writing" to="/blog" linkLabel="All posts" />
        <PostList posts={posts} />
      </section>

      <section className="py-10" aria-labelledby="projects">
        <SectionHeading title="Projects" to="/projects" linkLabel="All projects" />
        <div className="grid gap-4 md:grid-cols-3">
          {featured.map((p) => (
            <ProjectCard key={p.title} project={p} />
          ))}
        </div>
      </section>

      <section className="py-10" aria-labelledby="speaking">
        <SectionHeading title="Speaking" to="/speaking" linkLabel="All talks">
          Conference talks, meetups, workshops, and podcasts.
        </SectionHeading>
        <ul className="divide-y divide-border">
          {recentTalks.map((t) => (
            <li key={t.title + t.date} className="py-5">
              <TalkItem talk={t} compact />
            </li>
          ))}
        </ul>
      </section>

      <section className="py-10">
        <Newsletter />
      </section>
    </main>
  )
}
