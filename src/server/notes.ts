import { createServerFn } from '@tanstack/react-start'
import type { Note } from 'content-collections'
import { catalog } from './content'

export type NoteSummary = Pick<Note, 'slug' | 'title' | 'date' | 'tags' | 'readingTime'>

/** Listing pages get summaries, not the full document, to keep the client payload small. */
export function summarizeNote({ slug, title, date, tags, readingTime }: Note): NoteSummary {
  return { slug, title, date, tags, readingTime }
}

export const listNotes = createServerFn({ method: 'GET' }).handler(
  async (): Promise<NoteSummary[]> => catalog.notes().map(summarizeNote)
)

export const getNote = createServerFn({ method: 'GET' })
  .inputValidator((slug: string) => slug)
  .handler(async ({ data: slug }) => catalog.note(slug))
