# kevinschuchard.com

Personal blog and site. TanStack Start (React 19, Vite 8, file-based routes) with full prerender, Content Collections for MDX, Tailwind 4, TypeScript strict, pnpm.

## Commands

- `pnpm dev` / `pnpm build` / `pnpm preview`
- `pnpm check` runs build, typecheck, lint, format check, and tests. Run it before finishing any change. Build must come first: it generates `.content-collections/` and `src/routeTree.gen.ts`, which typecheck depends on.
- `pnpm new-post "Title" [--folder]` scaffolds a Post as a draft.

## Where things live

- Content: `content/blog/*.mdx`, typed data in `content/{site,projects,speaking,work}.ts`. `content/work.ts` is the public work history: official titles, one domain line per role, no metrics.
- Schema and MDX pipeline: `content-collections.ts` (Zod schema, remark/rehype plugins, Shiki themes). A Post needs `title`, `date`, and `summary`; `tags`, `updated`, `image`, and `canonicalUrl` are optional. Headings in a Post body start at `##`; a body that starts at `#` is shifted down so the page title stays the only h1. Code fences take Shiki meta: `{1,3-5}` highlights lines, `title="file.ts"` adds a title bar. Images referenced by absolute path from `public/` get intrinsic width and height at build time.
- Routes: `src/routes/`. `rss[.]xml.ts` and `sitemap[.]xml.ts` are server routes that are prerendered.
- Content queries go through the Catalog (`src/server/catalog.ts`, see `GLOSSARY.md`). It owns the Draft rule, ordering, neighbours, Tags, and sitemap data, and its tests use fixture arrays. `src/server/content.ts` is the only module that imports `content-collections`. Server functions in `src/server/` and server routes read from it; components and route module bodies never do, so the content JSON never ships to the client.
- Theme tokens, fonts (Mona Sans, JetBrains Mono), and code colours: `src/styles/app.css`. The page design (12-column grid, rail labels, row lists, post body) is plain CSS in `src/styles/site.css`; its header lists the class prefixes. Use the tokens (`var(--fg)`, or the semantic utilities `bg-bg`, `text-fg`, `text-fg-muted`, `border-border`, `text-accent`) rather than raw colors so dark mode keeps working.
- SEO and AEO: `src/lib/seo.ts` builds page meta; `src/lib/structured-data.ts` builds the JSON-LD `@graph` (Person, WebSite, ProfilePage, BlogPosting, BreadcrumbList). `/llms.txt` and `/llms-full.txt` come from `src/lib/llms.ts`; the RSS feed carries full post HTML (`src/server/post-html.tsx`). Server routes with no `<a href>` to them must be listed in `pages` in `vite.config.ts`, because the prerender crawler follows anchors only.
- Post share cards: the Vite plugin in `src/lib/og/` renders `/static/og/<slug>.png` for each Published Post at build time (satori + resvg), unless the Post sets `image` in its frontmatter.
- The home page is the Hero plus the Timeline (`src/lib/timeline.ts`, pure and tested): Roles, Projects, Posts, and Talks in one list. `?show=` on `/` filters it. Shared page parts (`PageHead`, `Section`, `PostRows`) are in `src/components/Page.tsx`.
- Snow Line, the game in the rule above the Timeline, is its own domain in `src/snowline/`, kept ready to move into its own app. Read `src/snowline/README.md` before changing it. Layers: `core/` (pure, tested), `game/` (the browser game; nothing from the site), `embed/` (the only part that knows the site). The site imports only from `@/snowline`; ESLint enforces the layers. The home page ships only the trigger (`embed/trigger.css`, imported by `app.css`); the game and `game.css` load lazily from it. The build fails if game code reaches the home page's first load or the Snow Line code there passes 8 KB (`src/lib/snowline-budget/`). The open game masks the URL as `/play-snowline` (a router mask on `/?play=true`, not a navigation) so PostHog counts it as its own page. Each ride sends one `snowline_run` event when it ends (properties in `core/stats.ts`). Courses are daily; `?course=6-2026-11-23` shares one.
- `tools/snowline-video/` makes the Snow Line video for social posts (HyperFrames). It records the real site and game in headless Chrome on a virtual clock; read its README before changing it. Its capture finds the game by `.sl-trigger` and `.sl-stats`, so a rename there breaks it.
- A change to how Snow Line plays (the hills, the physics, the release grading, or the physics clock) raises `COURSE_VERSION` in `src/snowline/core/terrain.ts` by 1, in the same change. `src/snowline/core/version.test.ts` fails when the rules change: raise the version and add a line with the new fingerprint (never edit an old line). A change to drawing, sound, the camera, or the overlay keeps the version. The version is in every course code and seed: links from before the bump say the course has changed, and ghosts recorded on the old version stop playing.

## Conventions

- Aliases: `@/*` is `src/*`, `@content/*` is `content/*`.
- Prettier formats code; `content/blog` is excluded so code samples in posts keep the author's style.
- Every page `<main>` has `id="main"` for the skip link.
- URLs are stable: post slugs are the file name (`YYYY-MM-DD-title`). `/events`, `/blog/page/*`, `/notes` (Notes were retired), and `/play-hairline` (the game's old name) are 301 redirects kept for old links.
- Environment variables are read at build time (see `.env.example`): `VITE_POSTHOG_KEY` and `VITE_POSTHOG_HOST` for PostHog, `VITE_GISCUS_*` for giscus comments. Each feature renders nothing when its variables are unset.
- Redirects, feeds, and the sitemap must stay host-agnostic. Nothing Vercel-specific belongs in the app so the site can move to Cloudflare Workers by swapping the Nitro plugin.
- Optional frontmatter fields become `null` in the transform (the generated document must be JSON-serializable). Prefer `type` aliases over `interface` for anything returned from a collection transform.

## Agent setup

`CLAUDE.md` imports this file, so Claude Code and Codex read the same rules. Claude Code reads `.claude/`. Codex reads `.codex/` (config, command rules, the SessionStart hook, and `deny-guard.mjs`, a hook that applies the deny list of `.claude/settings.json`) after you trust the project and approve the hooks in `/hooks`. Skills live in `.claude/skills/`; `.agents/skills` is a symlink to them for Codex. Command permissions live in `.claude/settings.json`. `.codex/rules/default.rules` is generated from them: after a change to `permissions`, run `pnpm agents:sync`. `pnpm check` fails when the two do not agree. `.agents/plugins/marketplace.json` gives Codex the mattpocock skills plugin.
