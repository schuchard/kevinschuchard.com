import { execSync } from 'node:child_process'
import { defineConfig } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'
import contentCollections from '@content-collections/vite'
import { ogImages } from './src/lib/og/plugin.ts'
import { snowlineBudget } from './src/lib/snowline-budget/plugin.ts'

/**
 * When the site last changed: the last commit date, or the build time when git
 * history is not available. The sitemap uses it for pages that are not Posts.
 */
function siteUpdated() {
  let date = new Date()
  try {
    const committed = new Date(execSync('git log -1 --format=%cI', { encoding: 'utf8' }).trim())
    if (!Number.isNaN(committed.getTime())) date = committed
  } catch {
    /* no git: keep the build time */
  }
  return date.toISOString()
}

export default defineConfig({
  define: { __SITE_UPDATED__: JSON.stringify(siteUpdated()) },
  resolve: { tsconfigPaths: true },
  plugins: [
    contentCollections(),
    tailwindcss(),
    tanstackStart({
      srcDirectory: 'src',
      prerender: {
        enabled: true,
        crawlLinks: true,
        // Copy linked images as binary assets. Prerendering writes them as UTF-8.
        filter: ({ path }) => !path.startsWith('/static/'),
        autoSubfolderIndex: true,
      },
      // The crawler follows <a href> only, so routes without a link are listed here.
      // /play-snowline is never prerendered: the server redirects it into the
      // game and keeps `?course` (a static page would drop it).
      pages: [
        { path: '/sitemap.xml' },
        { path: '/llms.txt' },
        { path: '/llms-full.txt' },
        { path: '/play-snowline', prerender: { enabled: false } },
      ],
    }),
    viteReact(),
    nitro({
      routeRules: {
        '/projects/sunlit-oasis': { redirect: { to: '/projects/wildspire', status: 301 } },
        '/static/sunlit-oasis/**': { redirect: { to: '/static/wildspire/**', status: 301 } },
      },
    }),
    ogImages({ contentDir: 'content/blog' }),
    // Fails the build when Snow Line's game reaches the home page's first load.
    snowlineBudget(),
  ],
})
