# kevinschuchard.com modernization plan

Written 2026-09-05 against commit `9f947c9` (Update bio, 2025-05-12).

**Status (2026-09-05):** Phases 0 through 4 are implemented on the `claude/repo-modernization-plan-005e46` branch. Remaining manual steps: set `VITE_GA_ID` (and optionally `VITE_GISCUS_*`) in Vercel, confirm the Vercel project picks up the `tanstack-start` framework preset from `vercel.json`, and review `content/speaking.ts` topics plus the draft note in `content/notes/`.

## 1. Where the repo is today

The site is a lightly customized fork of `timlrx/tailwind-nextjs-starter-blog` v1.5.3 (2022). It builds and deploys on Vercel, but every layer is three to four major versions behind and the content layer is abandoned upstream.

| Layer           | Current                                                                                     | Status                                           |
| --------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Framework       | Next.js 12.1.6, Pages Router, React 17 + Preact alias in prod                               | 4 majors behind; React 17                        |
| Content         | Contentlayer 0.2.5 + mdx-bundler 9                                                          | Contentlayer is unmaintained (archived)          |
| Styling         | Tailwind 3.0, JS config, `@tailwindcss/typography` 0.5                                      | Tailwind 4 is CSS-first                          |
| Language        | TypeScript 4.6 RC, `strict: false`                                                          |                                                  |
| Lint/format     | ESLint 7 (`.eslintrc.js`), Prettier 2, Husky 6, lint-staged 11                              | ESLint 9 flat config is the standard             |
| Package manager | npm, 1 MB `package-lock.json`, no `engines`, no `.nvmrc`                                    | Local Node is 25; Next 12 was never tested there |
| CI              | none (no `.github/`)                                                                        | Nothing runs on PRs                              |
| Tests           | none                                                                                        |                                                  |
| Docs            | `README.md` is the template's README; `package.json` name is `tailwind-nextjs-starter-blog` |                                                  |

### Content inventory

- 16 posts: 13 from 2018 to 2019, 3 from June 2023. All by one author.
- 8 projects in `data/projectsData.ts`, 19 speaking events in `data/eventsData.ts` (all 2017 to 2019).
- Features the posts actually use: GFM, fenced code, a few inline images. Zero use of KaTeX, citations, footnotes, or `TOCInline`, so those plugins and their CSS are dead weight.

### Bugs live on the site right now

1. **Broken images** in two posts. `2018-10-22-angular-cli-prompts` and `2018-11-20-schematic-sandbox` reference `../../img/blog/...` paths from the old Gatsby site. The files are not in this repo and the live pages render broken images.
2. **"View on GitHub" link 404s.** `layouts/PostLayout.tsx:14` builds `/blob/master/...` but the default branch is `main`.
3. **Author email typo.** `data/authors/kevinschuchard.mdx` has `schuchard.keivn@gmail.com`.
4. **Duplicate tags.** `schematic` (4 posts) and `schematics` (1 post) are separate tag pages.
5. **Useless meta description.** `siteMetadata.description` is just "Kevin Schuchard", so every page's description and the home tagline are the author's name.
6. **Events page shows only the first link** per event and uses the generic project `Card` (there is a `// todo` in `pages/events.tsx`). Slides, video, and repo links are dropped.
7. **Stale bio.** About page says "certified Nx Expert ... Angular". The resume positions the role as Director of Engineering, Web Platform and AI-Native Delivery, second-in-command to the CEO, and introduces LineupSmith.

### Dead code to remove

- Five newsletter API routes (`pages/api/{mailchimp,buttondown,convertkit,klaviyo,revue}.ts`) and their env vars. `newsletter.provider` is `''`; the home page uses a beehiiv iframe instead.
- Analytics components (Plausible, SimpleAnalytics, Umami, GA) with no IDs configured.
- Utterances and Disqus comment providers (giscus is the configured one).
- `rehype-katex`, `rehype-citation`, `remark-math`, `remark-footnotes`, `data/references-data.bib`, `katex.css`.
- `lib/service-worker.ts` (unregisters a service worker that no longer exists).
- `scripts/compose.js` (inquirer-based post generator, replace with a tiny script).
- The template README and the "Deploy with Vercel" badge for someone else's repo.

## 2. Target stack

This mirrors the LineupSmith stack from the resume, so one set of tools covers both projects.

| Concern         | Choice                                                                                                                                            | Why                                                                                                                                            |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Package manager | **pnpm 10** via `packageManager` field + Corepack, `.nvmrc` = Node 22 LTS                                                                         | Requested. Strict node_modules catches phantom deps.                                                                                           |
| Framework       | **TanStack Start** (1.168+) on React 19, Vite 8, file-based TanStack Router                                                                       | Requested. Type-safe routes, loaders, SSR plus full prerender for a static blog.                                                               |
| Content         | **Content Collections** (`@content-collections/core`, `/vite`, `/mdx`)                                                                            | Maintained Contentlayer successor. Zod frontmatter schemas, computed fields, typed `allPosts`, MDX compiled at build. Velite is the runner-up. |
| MDX pipeline    | `remark-gfm`, `rehype-slug`, `rehype-autolink-headings`, **`rehype-pretty-code` (Shiki)**                                                         | Shiki highlights at build time with real VS Code grammars and dual light/dark themes. Drops Prism CSS and the client-side highlighting cost.   |
| Styling         | **Tailwind 4** via `@tailwindcss/vite`, CSS-first `@theme`, `@plugin "@tailwindcss/typography"`                                                   | Delete `tailwind.config.js`; design tokens live in `app.css`.                                                                                  |
| Theme toggle    | 10-line inline script + `data-theme` + `localStorage`                                                                                             | Removes `next-themes`; no flash on load.                                                                                                       |
| Fonts           | `@fontsource-variable/inter` + `@fontsource-variable/jetbrains-mono`                                                                              | Self-hosted, matches current Inter.                                                                                                            |
| Types           | TypeScript 5.9, `strict: true`                                                                                                                    | Content Collections generates types from the Zod schema, so strict is cheap.                                                                   |
| Lint/format     | ESLint 9 flat config + `typescript-eslint` 8 + `eslint-plugin-react-hooks` + `eslint-plugin-jsx-a11y`; Prettier 3 + `prettier-plugin-tailwindcss` |                                                                                                                                                |
| Git hooks       | `lint-staged` + `simple-git-hooks` (or Husky 9)                                                                                                   | Same behavior as today, current versions.                                                                                                      |
| Tests           | Vitest for content helpers and feed generation; Playwright smoke test on the prerendered output (optional)                                        |                                                                                                                                                |
| CI              | GitHub Actions: `pnpm install --frozen-lockfile`, typecheck, lint, build, URL-parity check. Renovate for dependency PRs.                          | Nothing runs today.                                                                                                                            |
| Hosting         | **Vercel** now, Cloudflare Workers later                                                                                                          | Full prerender and no host-specific APIs keep the move to a preset change.                                                                     |
| Comments        | Keep **giscus** (framework-agnostic script)                                                                                                       | Already configured through env vars.                                                                                                           |
| Newsletter      | Keep **beehiiv** embed, wrapped in a component                                                                                                    |                                                                                                                                                |
| Analytics       | **Google Analytics 4** via a small gtag component, measurement ID from `VITE_GA_ID`                                                               | Requested. Not currently wired up (see Decisions).                                                                                             |

### Alternative considered

Upgrading to the template's v2 (Next 15 App Router, contentlayer2, pliny, Tailwind 4) is roughly a one-day job and keeps all the template's features. It was rejected because it keeps Next and the pliny abstraction layer, and TanStack Start was the stated preference. It remains the fallback if TanStack Start's prerender or MDX story hits a blocker.

## 3. Proposed layout

```
content/
  blog/
    2023-06-24-nx-migration.mdx
    2018-11-20-schematic-sandbox/
      index.mdx                 # posts with images get a folder
      run-schematic-diff.png
  projects.ts                   # typed data, status: active | archived
  speaking.ts                   # typed data, links by kind
  work.ts                       # career timeline for /about
  site.ts                       # name, tagline, socials, urls
src/
  routes/
    __root.tsx                  # html shell, theme script, header, footer
    index.tsx                   # home
    blog.index.tsx              # all posts grouped by year, tag filter
    blog.$slug.tsx              # post
    tags.index.tsx
    tags.$tag.tsx
    projects.tsx
    speaking.tsx                # was /events, redirect kept
    about.tsx
    rss[.]xml.ts                # server route, prerendered
    sitemap[.]xml.ts
  components/                   # Header, Footer, ThemeToggle, PostList, Tag, Callout, Pre (copy button), ...
  lib/                          # content queries, dates, seo helpers
  styles/app.css                # @import "tailwindcss"; @theme tokens; prose overrides
content-collections.ts
vite.config.ts
eslint.config.js
prettier.config.js
.nvmrc
.github/workflows/ci.yml
CLAUDE.md
```

## 4. Facelift direction

Keep the quiet, editorial feel. Change what makes it look like every other template install: gray-on-gray links, a "Latest" heading with the author's name as the tagline, and generic cards.

- **Identity.** Home hero uses the resume positioning: name, "Director of Engineering · Web Platform & AI-Native Delivery", two-sentence bio, and a row of links (LineupSmith, Briebug, GitHub, LinkedIn, RSS). Then recent writing (5), selected projects (3), recent speaking.
- **Accent color.** `primary` is currently `slate`, so links are indistinguishable from body text. The unused Nord palette is already in the config. Adopt one Nord frost blue as the accent (`#5E81AC` light, `#88C0D0` dark) and keep neutral grays for everything else.
- **Typography.** Inter Variable for text, JetBrains Mono for code, tighter heading tracking, a 65 to 70 character reading measure on posts.
- **Post page.** Reading time and updated date in the header, sticky table of contents on wide screens, Shiki code blocks with title bar and copy button, prev/next, "Edit on GitHub" pointing at `main`, giscus below, beehiiv embed in the footer.
- **Blog index.** Drop client-side search and pagination (16 posts do not need either). Single list grouped by year with tag filter pills. Tag pages stay for existing URLs.
- **Projects.** Cards with tech tags and an active/archived badge. Add LineupSmith at the top with a real screenshot. Store screenshots in the repo instead of hot-linking raw.githubusercontent.com.
- **Speaking** (renamed from Events, with a redirect). Timeline grouped by year, each entry showing every link as a chip by kind (slides, video, repo, podcast). Add a short "Available to speak on" list drawn from the resume topics.
- **About.** Rewrite using the resume as source material: current role and scope, Briebug client timeline (MapQuest, FedEx, Maxar, SiriusXM), open source with download and star counts, LineupSmith, and the swim/bike/run line. No resume page or PDF on the site.
- **Footer.** Remove empty Facebook and YouTube icons. Add RSS.
- **Dark mode** via CSS variables on `data-theme`, no flash, system default.

## 5. Posting workflow

The goal is to make publishing a five-minute task.

- **Schema** (Zod, in `content-collections.ts`): `title`, `date`, `summary`, `tags`, optional `updated`, `draft`, `image`, `canonicalUrl`. Build fails on a bad frontmatter field instead of rendering `undefined`.
- **`pnpm new-post "Title"`** creates `content/blog/YYYY-MM-DD-title-slug.mdx` with frontmatter filled in. Add `--folder` to create the image folder variant.
- **Drafts.** `draft: true` renders in `pnpm dev`, excluded from build and feeds in production.
- **Co-located images.** Drop an image next to `index.mdx` and reference it relatively. A small remark plugin resolves the path and injects width/height at build.
- **MDX components** available without imports: `Callout`, `Figure` (image with caption), `YouTube`, `Video`. Keep the list short.
- **Preview.** Every PR gets a Vercel preview URL and a CI pass (types, lint, build, frontmatter validation).
- **Optional: a Notes section** for 100 to 300 word posts. Lowering the bar to publish is the single biggest lever for posting more.

### Post ideas already in the resume

- Cutting Nx merge-pipeline time 59% (median) and PR check latency 73% (p90) with distributed task execution, and holding it flat while the suite grew 212%.
- Replacing path-based CODEOWNERS with a project-graph ownership model and machine-enforced conformance rules.
- Writing AI-assisted development standards for a 40-person engineering org.
- Architecting a two-way SMS platform with a fail-closed authorization model, then handing it off with a runbook.
- Finding a 15-day silent data-loss defect through a Datadog tagging schema.
- TanStack Start on Cloudflare Workers with Supabase and Stripe: what LineupSmith taught me.
- Property-based testing a fairness solver.
- Consolidating a CakePHP, Java, and Objective-C stack into one 242-project monorepo.

## 6. Phases

### Phase 0: Stop the bleeding (about 1 hour, ship on the current stack)

1. Fix the two posts with broken images using the files recovered from `schuchard/kevinschuchard.com-2023` (now in `public/static/images/blog/`).
2. Change `blob/master` to `blob/main` in `layouts/PostLayout.tsx`.
3. Fix the email typo, merge `schematics` into `schematic`, set a real `description`.
4. Update `data/authors/kevinschuchard.mdx` and the projects list from the resume (add LineupSmith).
5. Add `.nvmrc` (Node 20 for the Next 12 build) and `engines`.
6. Open a PR, verify the Vercel preview, merge.

Skip `pnpm import` here. The lockfile is discarded in Phase 1 anyway.

### Phase 1: Scaffold (about 1 day)

1. `pnpm create @tanstack/start` into the repo (or hand-create `vite.config.ts`, `src/router.tsx`, `src/routes/__root.tsx`). Set `packageManager`, `.nvmrc` = 22, `engines`.
2. Tailwind 4 with `@tailwindcss/vite`, `app.css` with `@theme` tokens and typography plugin.
3. TypeScript 5.9 strict, ESLint 9 flat config, Prettier 3, lint-staged + simple-git-hooks.
4. Root layout: header, footer, theme toggle, fonts, metadata helper.
5. GitHub Actions CI, Renovate config.
6. Vitest wired with one trivial test.

### Phase 2: Content pipeline (about 1 day)

1. Content Collections with the Zod schema; computed `slug`, `readingTime`, `toc`.
2. MDX with `remark-gfm`, `rehype-slug`, `rehype-autolink-headings`, `rehype-pretty-code` (Shiki, `github-light` / `github-dark` or Nord).
3. Move `data/blog/*.mdx` to `content/blog/`. Slugs stay `YYYY-MM-DD-name` so URLs do not change. Move the two image posts into folders with their recovered images.
4. Port `projectsData.ts`, `eventsData.ts` to typed `content/*.ts`. Add `content/work.ts` from the resume.
5. `/rss.xml` and `/sitemap.xml` server routes, both prerendered. Vitest covers feed output.
6. Prerender configuration: crawl from `/`, plus every post, tag, and feed.

### Phase 3: Pages and facelift (about 2 days)

1. Home, blog index, post, tags, projects, speaking, about, 404.
2. Per-route `<head>` metadata (title, description, canonical, Open Graph, Twitter card).
3. `Pre` with copy button, `Callout`, `Figure`, `YouTube`.
4. giscus and beehiiv components on the post page.
5. Accessibility pass: focus states, skip link, contrast, heading order.

### Phase 4: Cutover (about half a day)

1. URL parity: crawl the live sitemap, request each path on the preview, expect 200 (or 301 for `/events` and `/blog/page/N`).
2. Redirects: `/events` to `/speaking`, `/blog/page/*` to `/blog`.
3. Vercel: set framework to TanStack Start (Nitro/Vercel preset), build command `pnpm build`, Node 22, move giscus env vars, add `VITE_GA_ID`. Avoid Vercel-only APIs so the later Cloudflare Workers move is a preset swap.
4. Delete `pages/`, `layouts/`, `components/`, `lib/`, `data/`, `css/`, `contentlayer.config.ts`, `next.config.js`, `tailwind.config.js`, `postcss.config.js`, `.eslintrc.js`, `package-lock.json`, template `README.md`.
5. Write a real `README.md` (what the site is, how to run, how to post) and a `CLAUDE.md` (stack, conventions, where content lives, how to add a post).

### Phase 5: Publish (ongoing)

1. `pnpm new-post` script.
2. Pick one resume topic above and publish it the same week the site cuts over.
3. Notes section: a second content collection with a lighter schema (title, date, body) at `/notes`.
4. Optional Open Graph image generation per post (satori) once there is something to share.

## 7. Decisions (resolved 2026-09-05)

1. **Hosting.** Vercel now. Cloudflare Workers later; keep the app host-agnostic (full prerender, no Vercel-specific APIs) so the move is a preset change.
2. **Analytics.** Google Analytics. Note: GA is not wired up today. `siteMetadata.analytics.googleAnalyticsId` is empty and the live HTML has no gtag script. The new site reads the measurement ID from an env var; the ID still needs to be supplied.
3. **Missing images.** Recovered. The old Gatsby source lives at `schuchard/kevinschuchard.com-2023` and the three files are now in `public/static/images/blog/`.
4. **Rename Events to Speaking** with a `/events` redirect. Yes.
5. **Notes section** for short posts. Yes, lands after cutover.
6. **No resume on the site.** The `/resume` route and PDF are dropped. The resume is still the source for the About copy and the `content/work.ts` timeline, but nothing on the site is labeled or downloadable as a resume.

## 8. Risks

- TanStack Start ships often (1.168 at time of writing). Pin exact versions and let Renovate batch updates weekly.
- Content Collections' MDX compiles with `@mdx-js/mdx`; custom remark plugins from `lib/` (code titles, image sizing) need to be re-checked against the current mdast types. Budget an hour.
- Full prerender means any route that reads `process.env` at request time must be moved to build time. Only giscus config does this today.
- Vercel's TanStack Start preset is the least-traveled part of this plan. Verify the preview deploy in Phase 1, not Phase 4.
