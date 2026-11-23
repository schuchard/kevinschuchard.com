import { defineCollection, defineConfig } from '@content-collections/core'
import { compileMDX } from '@content-collections/mdx'
import { z } from 'zod'
import remarkGfm from 'remark-gfm'
import rehypeSlug from 'rehype-slug'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import rehypePrettyCode from 'rehype-pretty-code'
import readingTime from 'reading-time'
import githubLight from 'shiki/themes/github-light.mjs'
import { remarkImageSize } from './src/lib/mdx/remark-image-size'
import { remarkNormalizeHeadings } from './src/lib/mdx/remark-normalize-headings'
import { extractToc } from './src/lib/mdx/toc'

const isoDate = z
  .union([z.string(), z.date()])
  .transform((v) => new Date(v).toISOString())
  .refine((v) => v !== 'Invalid Date', 'Invalid date')

// github-light, with the four token colours that fail 4.5:1 on the code
// background (--bg-subtle, #f2f2f2) and on highlighted lines (--accent-soft,
// #e6effc) darkened until they pass. The hue stays the same. Dark mode keeps
// github-dark-dimmed unchanged.
const LIGHT_TOKEN_FIXES: Record<string, string> = {
  '#d73a49': '#c43542', // keyword: 4.09 -> 4.77
  '#e36209': '#b14c07', // parameter: 3.12 -> 4.80
  '#22863a': '#1f7a35', // tag / inserted: 4.13 -> 4.82
  '#6a737d': '#636b74', // comment: 4.30 -> 4.83
}
const githubLightAA = {
  ...(JSON.parse(
    JSON.stringify(githubLight).replace(
      /#(?:d73a49|e36209|22863a|6a737d)\b/gi,
      (hex) => LIGHT_TOKEN_FIXES[hex.toLowerCase()]
    )
  ) as typeof githubLight),
  name: 'github-light-aa',
}

const prettyCodeOptions = {
  theme: { light: githubLightAA, dark: 'github-dark-dimmed' },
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
      /** The Markdown source, for llms-full.txt. Server-only: getPost leaves it out. */
      body: doc.content,
      readingTime: readingTime(doc.content).text,
      toc: extractToc(doc.content),
    }
  },
})

export default defineConfig({
  content: [posts],
})
