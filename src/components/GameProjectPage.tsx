import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { PageHead, Section } from '@/components/Page'

export type GameScreenshot = {
  id: string
  title: string
  src: string
  width: number
  height: number
  alt: string
  caption: string
}

type GameProjectPageProps = {
  title: string
  intro: ReactNode
  screenshots: GameScreenshot[]
}

export function GameProjectPage({ title, intro, screenshots }: GameProjectPageProps) {
  return (
    <main id="main" className="sg-wrap">
      <PageHead title={title} intro={intro} />
      {screenshots.map(({ id, title, src, width, height, alt, caption }, index) => (
        <Section key={id} id={id} title={title}>
          <figure className="sg-cols m-0">
            <a href={src}>
              <img
                className="block h-auto w-full"
                width={width}
                height={height}
                loading={index === 0 ? 'eager' : 'lazy'}
                src={src}
                alt={alt}
              />
            </a>
            <figcaption className="mt-4 max-w-prose">{caption}</figcaption>
          </figure>
        </Section>
      ))}
      <nav aria-label="Projects" className="sg-grid">
        <Link to="/projects" className="sg-cols underline">
          All projects
        </Link>
      </nav>
    </main>
  )
}
