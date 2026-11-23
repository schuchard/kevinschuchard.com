// Preload links for the latin web fonts. Without them the browser finds the
// fonts only after it parses app.css, so the text paints in the fallback first
// and swaps late. The `?url` import gives the same hashed file name that the
// @font-face rule in app.css points to, so the preload is reused, not fetched
// twice. Fonts are fetched in CORS mode, so the preload needs `crossOrigin`.
import monaSansLatin from '@fontsource-variable/mona-sans/files/mona-sans-latin-wght-normal.woff2?url'
import jetbrainsMonoLatin from '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2?url'

const preloadFont = (href: string) => ({
  rel: 'preload',
  href,
  as: 'font',
  type: 'font/woff2',
  crossOrigin: 'anonymous' as const,
})

/** Mona Sans: every page. */
export const sansFontPreload = preloadFont(monaSansLatin)

/** JetBrains Mono: post pages, where code shows. */
export const monoFontPreload = preloadFont(jetbrainsMonoLatin)
