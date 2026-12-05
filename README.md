# kevinschuchard.com

Personal site and blog of Kevin Schuchard: [kevinschuchard.com](https://www.kevinschuchard.com). Built with [TanStack Start](https://tanstack.com/start), [Content Collections](https://www.content-collections.dev), [Tailwind CSS 4](https://tailwindcss.com), and [Shiki](https://shiki.style). Every page is prerendered at build time and deployed on Vercel.

## Develop

Requires Node 22 (see `.nvmrc`) and pnpm (via Corepack: `corepack enable`).

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build        # prerenders the whole site into .output
pnpm preview      # serve the production build
pnpm check        # build, typecheck, lint, format check, tests
```

`pnpm check` runs the build first. The build generates `.content-collections/` and `src/routeTree.gen.ts`, and the typecheck needs both.

## Write

```bash
pnpm new-post "My Post Title"            # content/blog/YYYY-MM-DD-my-post-title.mdx
pnpm new-post "My Post Title" --folder   # .../YYYY-MM-DD-my-post-title/index.mdx for co-located images
```

New files start as `draft: true`: visible in `pnpm dev`, excluded from the production build, the feed, and the sitemap. Remove the flag to publish.

Frontmatter is validated by the Zod schema in `content-collections.ts`. Posts need `title`, `date`, and `summary`; `tags`, `updated`, `image`, and `canonicalUrl` are optional. Headings in the body should start at `##`; a body that starts at `#` is shifted down automatically so the page title stays the only h1.

Code fences support Shiki meta: `{1,3-5}` highlights lines, `title="file.ts"` adds a title bar. Images referenced by absolute path from `public/` get intrinsic width and height at build time.

## Layout

```
content/              posts and typed data (site, projects, speaking, work)
src/routes/           file-based routes, including rss.xml and sitemap.xml
src/server/           the Catalog and the server functions that read it
src/components/       UI, plus MDX component overrides in components/mdx
src/lib/              seo, structured data, llms.txt, the Timeline, share cards
src/styles/           app.css (theme tokens, fonts, code colours), site.css (page design)
src/snowline/         Snow Line, the game in the rule above the Timeline
tools/snowline-video/ the rig that records the game for release videos
```

`GLOSSARY.md` defines the words the code uses (Post, Draft, Catalog, Timeline, and the others).

## How it is built

- **The Catalog.** `src/server/catalog.ts` owns every content query: the Draft rule, the order, the neighbours of a Post, Tags, and the sitemap data. It takes plain arrays, so its tests use fixtures. `src/server/content.ts` is the only module that imports `content-collections`, so the content JSON does not ship to the browser.
- **The Timeline.** The home page is one list of Roles, Projects, Posts, and Talks. `src/lib/timeline.ts` builds it with pure functions.
- **Share cards.** A Vite plugin in `src/lib/og/` renders `/static/og/<slug>.png` for each published Post at build time (satori and resvg).
- **Snow Line.** The game has three layers: `core/` (pure and tested), `game/` (the browser game), and `embed/` (the only part that knows the site). ESLint enforces the layers. See `src/snowline/README.md`.
- **Build guards.** The build fails if game code reaches the first load of the home page, or if the Snow Line code there is larger than 8 KB (`src/lib/snowline-budget/`). A fingerprint test fails when the game rules change without a new course version.

## Configuration

Environment variables are read at build time (see `.env.example`):

- `VITE_POSTHOG_KEY` enables PostHog web analytics (cookieless). `VITE_POSTHOG_HOST` points it at the reverse proxy.
- `VITE_GISCUS_*` enables giscus comments on posts.

Both features render nothing when unset.

## Deploy

Vercel builds with `vite build`; the Nitro plugin emits Vercel's Build Output API format automatically. `vercel.json` pins the framework preset. Moving to Cloudflare Workers means swapping the Nitro plugin for `@cloudflare/vite-plugin`; nothing else is host-specific.

## License

The code is under the [MIT license](LICENSE). The content (the Posts, the work history, the photographs, the logo, and the Snow Line name and icons) is not: see [content/LICENSE.md](content/LICENSE.md). The fonts are Mona Sans and JetBrains Mono, both under the SIL Open Font License.
