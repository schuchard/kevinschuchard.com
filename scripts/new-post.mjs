#!/usr/bin/env node
// Usage:
//   pnpm new-post "My Post Title"            -> content/blog/YYYY-MM-DD-my-post-title.mdx
//   pnpm new-post "My Post Title" --folder   -> content/blog/YYYY-MM-DD-my-post-title/index.mdx (for co-located images)
import { mkdirSync, existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const args = process.argv.slice(2)
const flags = new Set(args.filter((a) => a.startsWith('--')))
const title = args
  .filter((a) => !a.startsWith('--'))
  .join(' ')
  .trim()

if (!title) {
  console.error('Usage: pnpm new-post "Title" [--folder]')
  process.exit(1)
}

const today = new Date().toISOString().slice(0, 10)
const slug = title
  .toLowerCase()
  .replace(/['"’]/g, '')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
const name = `${today}-${slug}`
const dir = 'content/blog'

const frontmatter = `---
title: '${title.replace(/'/g, "''")}'
date: ${today}T00:00:00.000Z
summary: ''
tags: []
draft: true
---
`

const body = `${frontmatter}
Write here. Headings start at \`##\`. Code fences support \`{1,3-4}\` line highlights and \`title="file.ts"\`.
`

let file
if (flags.has('--folder')) {
  const folder = join(dir, name)
  mkdirSync(folder, { recursive: true })
  file = join(folder, 'index.mdx')
} else {
  file = join(dir, `${name}.mdx`)
}

if (existsSync(file)) {
  console.error(`Already exists: ${file}`)
  process.exit(1)
}
writeFileSync(file, body)
console.log(`Created ${file}`)
console.log(
  'It is a draft: visible in `pnpm dev`, hidden from the production build until draft is removed.'
)
