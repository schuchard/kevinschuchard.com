import { createFileRoute, Link } from '@tanstack/react-router'
import { PageHead, Section } from '@/components/Page'
import { seo } from '@/lib/seo'

const description =
  'I built Rova to keep my Garmin history in one place and see how the terrain shaped each ride, run and hike.'

export const Route = createFileRoute('/projects_/rova')({
  head: () =>
    seo({
      title: 'Rova',
      path: '/projects/rova',
      description,
      image: '/static/rova/hiking.png',
      imageAlt: 'A hiking trail across the ridges of Kauaʻi in Rova',
    }),
  component: Rova,
})

const examples = [
  {
    id: 'hiking',
    title: 'Hiking',
    note: 'Kauaʻi · 10.32 mi',
    alt: 'An orange trail crosses shaded ridges in a 3D view of Kauaʻi. The elevation chart shows two deep dips.',
    caption:
      'Each activity pairs a route map with distance, moving time, pace, ascent and heart rate. Move across a chart to see where you were on the route at that moment.',
  },
  {
    id: 'cycling',
    title: 'Cycling',
    note: 'Tennessee and North Carolina · 122.47 mi',
    alt: 'A 3D map of a mountain ride with a wall along the full route. The wall rises with elevation and changes color with the grade.',
    caption:
      'The tallest part of the wall traces the long climb in the second half of this ride. Its height shows elevation, and the colors show how steep the road was at each turn.',
  },
  {
    id: 'heatmap',
    title: 'Heatmap',
    note: 'Denver and Boulder · 478 tracks',
    alt: 'A dark map of the Denver area with blue cycling routes and orange running routes clustered around Denver, Golden, Boulder and Broomfield.',
    caption:
      'The heatmap layers GPS tracks from multiple years on one map. Blue lines show rides and orange lines show runs. Filter by sport or date, compare two years, or zoom in to see the activities that pass through an area.',
  },
]

function Rova() {
  return (
    <main id="main" className="sg-wrap">
      <PageHead title="Rova" intro={description} />
      {examples.map(({ id, title, note, alt, caption }, index) => (
        <Section key={id} id={id} title={title} note={note}>
          <figure className="sg-cols m-0">
            <a href={`/static/rova/${id}.png`}>
              <img
                className="block h-auto w-full"
                width={1668}
                height={1030}
                loading={index === 0 ? 'eager' : 'lazy'}
                src={`/static/rova/${id}.png`}
                alt={alt}
              />
            </a>
            <figcaption className="mt-4 max-w-prose">{caption}</figcaption>
          </figure>
        </Section>
      ))}
      <Section id="explore" title="Beyond the map">
        <ul className="sg-cols max-w-prose space-y-4">
          <li>
            <strong>Overview and Activities</strong> give me a snapshot of recent workouts and a
            searchable history of every activity.
          </li>
          <li>
            <strong>Calendar and On This Day</strong> let me browse a month or see what I did on the
            same date in different years.
          </li>
          <li>
            <strong>Trends, Totals and Bests</strong> show how my mileage changes over time, compare
            weeks, months and years, and track personal records.
          </li>
          <li>
            <strong>Training and Health</strong> let me compare training load and recovery time with
            sleep, resting heart rate and heart rate variability.
          </li>
          <li>
            <strong>Nutrition</strong> brings in my Cronometer food diary and weight history so I
            can compare daily intake with calorie targets and follow my weight trend.
          </li>
        </ul>
      </Section>

      <Section id="archive" title="The archive">
        <div className="sg-cols max-w-prose space-y-4">
          <p>
            Every night, Rova saves the original Garmin files in a private Cloudflare R2 bucket. I
            keep those files so I can rebuild the archive when I want to measure something new.
          </p>
          <p>
            Rova builds Parquet tables locally. The web app and MCP server both use DuckDB to query
            them.
          </p>
          <Link to="/projects" className="inline-block underline">
            All projects
          </Link>
        </div>
      </Section>
    </main>
  )
}
