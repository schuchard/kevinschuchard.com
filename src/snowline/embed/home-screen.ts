// Add to Home Screen on iOS saves the manifest's `start_url`, not the address
// in the bar. The site's manifest starts at `/`, so an icon saved from the game
// opened the home page. While the game is open, the page's manifest link points
// at Snow Line's own manifest (start_url /play-snowline), so the icon opens the
// game.
//
// This changes the link in place. A new link through the route head would not
// work: the router keys head links by their attributes, so the site's link
// would stay in the page, first, next to the new one.

/** Snow Line's manifest. It starts at /play-snowline, in standalone display. */
export const SNOWLINE_MANIFEST = '/static/snowline/manifest.webmanifest'

/** The name under the icon on the home screen. */
const APP_TITLE = 'Snow Line'

/**
 * Points the page at Snow Line's manifest and home screen name. Returns the
 * function that puts the page back.
 */
export function setGameAsHomeScreenApp(doc: Document = document): () => void {
  const link = doc.querySelector<HTMLLinkElement>('link[rel="manifest"]')
  const before = link?.getAttribute('href') ?? null
  link?.setAttribute('href', SNOWLINE_MANIFEST)

  const title = doc.createElement('meta')
  title.name = 'apple-mobile-web-app-title'
  title.content = APP_TITLE
  doc.head.append(title)

  return () => {
    if (link && before !== null) link.setAttribute('href', before)
    title.remove()
  }
}
