import { createServerFn } from '@tanstack/react-start'
import type { Note } from 'content-collections'
import { catalog } from './content'

export type NoteSummary = Pick<Note, 'slug' | 'title' | 'date' | 'tags' | 'readingTime'>

export const listNotes = createServerFn({ method: 'GET' }).handler(
  async (): Promise<NoteSummary[]> =>
    catalog.notes().map(({ slug, title, date, tags, readingTime }) => ({
      slug,
      title,
      date,
      tags,
      readingTime,
    }))
)

export const getNote = createServerFn({ method: 'GET' })
  .inputValidator((slug: string) => slug)
  .handler(async ({ data: slug }) => catalog.note(slug))
