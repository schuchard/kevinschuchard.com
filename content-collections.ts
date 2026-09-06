import { defineCollection, defineConfig } from '@content-collections/core'
import { compileMDX } from '@content-collections/mdx'
import { z } from 'zod'
import remarkGfm from 'remark-gfm'
import rehypeSlug from 'rehype-slug'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import rehypePrettyCode from 'rehype-pretty-code'
import readingTime from 'reading-time'
import { remarkImageSize } from './src/lib/mdx/remark-image-size'
import { remarkNormalizeHeadings } from './src/lib/mdx/remark-normalize-headings'
import { extractToc } from './src/lib/mdx/toc'

const isoDate = z
  .union([z.string(), z.date()])
  .transform((v) => new Date(v).toISOString())
  .refine((v) => v !== 'Invalid Date', 'Invalid date')

const prettyCodeOptions = {
  theme: { light: 'github-light', dark: 'github-dark-dimmed' },
  keepBackground: false,
  defaultLang: 'plaintext',
}

const posts = defineCollection({
  name: 'posts',
  directory: 'content/blog',
  include: '**/*.mdx',
  schema: z.object({
    title: z.string().min(1),
    date: isoDate,
    updated: isoDate.optional(),
    summary: z.string().min(1),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    image: z.string().optional(),
    canonicalUrl: z.string().url().optional(),
    content: z.string(),
  }),
  transform: async (doc, ctx) => {
    const mdx = await compileMDX(ctx, doc, {
      remarkPlugins: [remarkGfm, remarkNormalizeHeadings, remarkImageSize],
      rehypePlugins: [
        rehypeSlug,
        [rehypeAutolinkHeadings, { behavior: 'wrap', properties: { className: 'heading-link' } }],
        [rehypePrettyCode, prettyCodeOptions],
      ],
    })
    // `2023-06-24-nx-migration.mdx` -> `2023-06-24-nx-migration`
    // `2023-06-24-nx-migration/index.mdx` -> `2023-06-24-nx-migration`
    const slug = doc._meta.path.replace(/\/index$/, '')
    // Optional fields become null: the generated document must be JSON-serializable.
    return {
      _meta: doc._meta,
      slug,
      title: doc.title,
      date: doc.date,
      updated: doc.updated ?? null,
      summary: doc.summary,
      tags: doc.tags,
      draft: doc.draft,
      image: doc.image ?? null,
      canonicalUrl: doc.canonicalUrl ?? null,
      mdx,
      readingTime: readingTime(doc.content).text,
      toc: extractToc(doc.content),
    }
  },
})

const notes = defineCollection({
  name: 'notes',
  directory: 'content/notes',
  include: '**/*.mdx',
  schema: z.object({
    title: z.string().min(1),
    date: isoDate,
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    content: z.string(),
  }),
  transform: async (doc, ctx) => {
    const mdx = await compileMDX(ctx, doc, {
      remarkPlugins: [remarkGfm, remarkNormalizeHeadings, remarkImageSize],
      rehypePlugins: [rehypeSlug, [rehypePrettyCode, prettyCodeOptions]],
    })
    return {
      _meta: doc._meta,
      slug: doc._meta.path.replace(/\/index$/, ''),
      title: doc.title,
      date: doc.date,
      tags: doc.tags,
      draft: doc.draft,
      mdx,
      readingTime: readingTime(doc.content).text,
    }
  },
})

export default defineConfig({
  content: [posts, notes],
})
