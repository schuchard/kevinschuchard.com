# kevinschuchard.com

The source of [kevinschuchard.com](https://www.kevinschuchard.com): Kevin Schuchard's work history, writing, talks, and projects, plus a small skiing game in the rule above the Timeline.

An AI coding agent maintains this repository under Kevin's direction. Kevin decides what gets built and merges each pull request. Most changes since the 2026 rewrite were written by an agent.

## How an agent maintains it

An agent starts each session with no memory of the last one. The repository has to carry what a new contributor needs on day one, and the checks have to catch what a careful reviewer would catch.

- **A map.** `CLAUDE.md` tells the agent where things live, which command proves a change, and which rules have no exceptions.
- **One vocabulary.** `GLOSSARY.md` defines the terms: Post, Draft, Catalog, Timeline, and the others. The code, the tests, and the documents use the same words.
- **One command.** `pnpm check` runs the build, the typecheck, the linter, the format check, and the tests. CI runs the same steps on every pull request.
- **Rules that a machine enforces.**
  - ESLint rejects an import that crosses a layer of the game.
  - The build fails if game code reaches the first load of the home page, or if the game code there is larger than 8 KB.
  - A fingerprint test fails if the rules of the game change without a new course version.
- **Pull requests that say what was verified.** Changes reach `main` through pull requests. CI rejects a description with an empty section.

A rule that matters here is a check. A rule that is only written down gets broken.

## Where to read

| File                     | What it holds                                              |
| ------------------------ | ---------------------------------------------------------- |
| `README.md`              | This page: what the repository is and how it is maintained |
| `CLAUDE.md`              | The map and the rules for the agent                        |
| `GLOSSARY.md`            | The terms of the domain                                    |
| `src/snowline/README.md` | The game: its layers, its lazy loading, and its versions   |

## Run it

Requires Node 22 (see `.nvmrc`) and pnpm (via Corepack: `corepack enable`).

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm check        # build, typecheck, lint, format check, tests
```

`pnpm check` runs the build first. The build generates `.content-collections/` and `src/routeTree.gen.ts`, and the typecheck needs both.

## How it is built

[TanStack Start](https://tanstack.com/start), [Content Collections](https://www.content-collections.dev), [Tailwind CSS 4](https://tailwindcss.com), and [Shiki](https://shiki.style). Every page is prerendered at build time.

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

- **The Catalog.** `src/server/catalog.ts` owns every content query: the Draft rule, the order, the neighbours of a Post, Tags, and the sitemap data. It takes plain arrays, so its tests use fixtures. `src/server/content.ts` is the only module that imports `content-collections`, so the content JSON does not ship to the browser.
- **The Timeline.** The home page is one list of Roles, Projects, Posts, and Talks. `src/lib/timeline.ts` builds it with pure functions.
- **Share cards.** A Vite plugin in `src/lib/og/` renders `/static/og/<slug>.png` for each published Post at build time (satori and resvg).
- **Snow Line.** The game has three layers: `core/` (pure and tested), `game/` (the browser game), and `embed/` (the only part that knows the site).

## Write a Post

```bash
pnpm new-post "My Post Title"            # content/blog/YYYY-MM-DD-my-post-title.mdx
pnpm new-post "My Post Title" --folder   # .../YYYY-MM-DD-my-post-title/index.mdx for co-located images
```

A new Post starts as `draft: true`: visible in `pnpm dev`, and absent from the production build, the feed, and the sitemap. Remove the flag to publish.

The Zod schema in `content-collections.ts` validates the frontmatter. A Post needs `title`, `date`, and `summary`; `tags`, `updated`, `image`, and `canonicalUrl` are optional. Headings in the body start at `##`. Code fences take Shiki meta: `{1,3-5}` highlights lines, and `title="file.ts"` adds a title bar.

## Configure and deploy

Environment variables are read at build time (see `.env.example`). `VITE_POSTHOG_KEY` enables cookieless PostHog web analytics, and `VITE_GISCUS_*` enables giscus comments on Posts. Each feature renders nothing when its variables are unset.

Vercel builds the site with `vite build`. Nothing in the app is specific to Vercel: a move to Cloudflare Workers means a swap of the Nitro plugin for `@cloudflare/vite-plugin`.

## Contribute

This is a personal site, so it does not take feature requests. Issues for bugs and typos are welcome, and so are small fixes by pull request. Fill in each section of the pull request template, because CI checks it.

## License

The code is under the [MIT license](LICENSE). The content (the Posts, the work history, the photographs, the logo, and the Snow Line name and icons) is not: see [content/LICENSE.md](content/LICENSE.md). The fonts are Mona Sans and JetBrains Mono, both under the SIL Open Font License.
