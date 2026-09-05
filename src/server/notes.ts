import { createServerFn } from '@tanstack/react-start'
import { allNotes, type Note } from 'content-collections'

export type NoteSummary = Pick<Note, 'slug' | 'title' | 'date' | 'tags' | 'readingTime'>

const showDrafts = !import.meta.env.PROD

function published(): Note[] {
  return allNotes.filter((n) => showDrafts || !n.draft).sort((a, b) => b.date.localeCompare(a.date))
}

export const listNotes = createServerFn({ method: 'GET' }).handler(
  async (): Promise<NoteSummary[]> =>
    published().map(({ slug, title, date, tags, readingTime }) => ({
      slug,
      title,
      date,
      tags,
      readingTime,
    }))
)

export const getNote = createServerFn({ method: 'GET' })
  .inputValidator((slug: string) => slug)
  .handler(async ({ data: slug }) => published().find((n) => n.slug === slug) ?? null)
