# kevinschuchard.com

Personal blog and site. TanStack Start (React 19, Vite 8, file-based routes) with full prerender, Content Collections for MDX, Tailwind 4, TypeScript strict, pnpm.

## Commands

- `pnpm dev` / `pnpm build` / `pnpm preview`
- `pnpm check` runs build, typecheck, lint, format check, and tests. Run it before finishing any change. Build must come first: it generates `.content-collections/` and `src/routeTree.gen.ts`, which typecheck depends on.
- `pnpm new-post "Title" [--folder]` scaffolds a Post as a draft. (`--note` still works, but Notes are retired: see below.)

## Where things live

- Content: `content/blog/*.mdx`, typed data in `content/{site,projects,speaking,work}.ts`. `content/work.ts` is the public work history: official titles, one domain line per role, no metrics (the resume carries those).
- Notes are retired: `/notes` and `/notes/*` redirect to `/blog`, and no page lists them. `content/notes` and the Catalog's Note support remain until a follow-up removes them.
- Schema and MDX pipeline: `content-collections.ts` (Zod schema, remark/rehype plugins, Shiki themes).
- Routes: `src/routes/`. `rss[.]xml.ts` and `sitemap[.]xml.ts` are server routes that are prerendered.
- Content queries go through the Catalog (`src/server/catalog.ts`, see `GLOSSARY.md`). It owns the Draft rule, ordering, neighbours, Tags, and sitemap data, and its tests use fixture arrays. `src/server/content.ts` is the only module that imports `content-collections`. Server functions in `src/server/` and server routes read from it; components and route module bodies never do, so the content JSON never ships to the client.
- Theme tokens, fonts (Mona Sans, JetBrains Mono), and code colours: `src/styles/app.css`. The page design (12-column grid, rail labels, row lists, post body) is plain CSS in `src/styles/site.css`; its header lists the class prefixes. Use the tokens (`var(--fg)`, or the semantic utilities `bg-bg`, `text-fg`, `text-fg-muted`, `border-border`, `text-accent`) rather than raw colors so dark mode keeps working.
- The home page is the Hero plus the Timeline (`src/lib/timeline.ts`, pure and tested): Roles, Projects, Posts, and Talks in one list. `?show=` on `/` filters it. Shared page parts (`PageHead`, `Section`, `PostRows`) are in `src/components/Page.tsx`.

## Conventions

- Aliases: `@/*` is `src/*`, `@content/*` is `content/*`.
- Prettier formats code; `content/blog` and `content/notes` are excluded so code samples in posts keep the author's style.
- Every page `<main>` has `id="main"` for the skip link.
- URLs are stable: post slugs are the file name (`YYYY-MM-DD-title`). `/events` and `/blog/page/*` are 301 redirects kept for old links.
- Redirects, feeds, and the sitemap must stay host-agnostic. Nothing Vercel-specific belongs in the app so the site can move to Cloudflare Workers by swapping the Nitro plugin.
- Optional frontmatter fields become `null` in the transform (the generated document must be JSON-serializable). Prefer `type` aliases over `interface` for anything returned from a collection transform.
