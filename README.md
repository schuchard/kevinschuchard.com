# kevinschuchard.com

Personal site and blog of Kevin Schuchard. Built with [TanStack Start](https://tanstack.com/start), [Content Collections](https://www.content-collections.dev), [Tailwind CSS 4](https://tailwindcss.com), and [Shiki](https://shiki.style). Every page is prerendered at build time and deployed on Vercel.

## Develop

Requires Node 22 (see `.nvmrc`) and pnpm (via Corepack: `corepack enable`).

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build        # prerenders the whole site into .output
pnpm preview      # serve the production build
pnpm check        # build, typecheck, lint, format check, tests
```

## Write

```bash
pnpm new-post "My Post Title"            # content/blog/YYYY-MM-DD-my-post-title.mdx
pnpm new-post "My Post Title" --folder   # .../YYYY-MM-DD-my-post-title/index.mdx for co-located images
pnpm new-post "A quick thought" --note   # content/notes/... (short posts, no summary)
```

New files start as `draft: true`: visible in `pnpm dev`, excluded from the production build, feeds, and sitemap. Remove the flag to publish.

Frontmatter is validated by the Zod schema in `content-collections.ts`. Posts need `title`, `date`, and `summary`; `tags`, `updated`, `image`, and `canonicalUrl` are optional. Headings in the body should start at `##`; a body that starts at `#` is shifted down automatically so the page title stays the only h1.

Code fences support Shiki meta: `{1,3-5}` highlights lines, `title="file.ts"` adds a title bar. Images referenced by absolute path from `public/` get intrinsic width and height at build time.

## Layout

```
content/          posts, notes, and typed data (site, projects, speaking)
src/routes/       file-based routes, including rss.xml and sitemap.xml
src/server/       server functions that query the content collections
src/components/   UI, plus MDX component overrides in components/mdx
src/lib/          date, seo, tags, and the remark/TOC helpers used at build
src/styles/       app.css: Tailwind 4 theme tokens and prose/code styles
```

## Configuration

Environment variables are read at build time (see `.env.example`):

- `VITE_POSTHOG_KEY` enables PostHog web analytics (cookieless). `VITE_POSTHOG_HOST` points it at the reverse proxy.
- `VITE_GISCUS_*` enables giscus comments on posts

Both features render nothing when unset.

## Deploy

Vercel builds with `vite build`; the Nitro plugin emits Vercel's Build Output API format automatically. `vercel.json` pins the framework preset. Moving to Cloudflare Workers means swapping the Nitro plugin for `@cloudflare/vite-plugin`; nothing else is host-specific.
