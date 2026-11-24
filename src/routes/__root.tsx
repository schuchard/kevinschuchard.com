import type { ReactNode } from 'react'
import { HeadContent, Outlet, Scripts, createRootRoute } from '@tanstack/react-router'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { Analytics } from '@/components/Analytics'
import { site } from '@content/site'
import appCss from '@/styles/app.css?url'
import { sansFontPreload } from '@/lib/fonts'

const THEME_INIT = `(function(){try{var s=localStorage.getItem('theme');var d=s?s==='dark':matchMedia('(prefers-color-scheme: dark)').matches;var r=document.documentElement;r.classList.toggle('dark',d);r.style.colorScheme=d?'dark':'light'}catch(e){}})();`

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: site.title },
      { name: 'description', content: site.description },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      sansFontPreload,
      // The SVG follows the visitor's color scheme; the .ico is for browsers without SVG icons.
      { rel: 'icon', href: '/static/favicons/favicon.ico', sizes: '32x32' },
      { rel: 'icon', type: 'image/svg+xml', href: '/static/favicons/favicon.svg' },
      { rel: 'apple-touch-icon', sizes: '180x180', href: '/static/favicons/apple-touch-icon.png' },
      // No site manifest: Safari keeps the first manifest a page reads, so one
      // here would win over Snow Line's when the game is saved to the home
      // screen. See src/snowline/embed/home-screen.ts.
      {
        rel: 'alternate',
        type: 'application/rss+xml',
        title: `${site.name} RSS`,
        href: '/rss.xml',
      },
    ],
  }),
  shellComponent: RootDocument,
  component: RootLayout,
})

function RootLayout() {
  return (
    <div className="sg">
      <Header />
      <Outlet />
      <Footer />
      <Analytics />
    </div>
  )
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
        <HeadContent />
      </head>
      <body className="flex min-h-screen flex-col font-sans">
        <a
          href="#main"
          className="sr-only bg-accent px-3 py-2 text-bg focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:ring-accent"
        >
          Skip to content
        </a>
        <div className="flex flex-1 flex-col">{children}</div>
        <Scripts />
      </body>
    </html>
  )
}
