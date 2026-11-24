// Add to Home Screen on iOS saves the manifest's `start_url`, not the address
// in the bar, and takes the icon from `apple-touch-icon`. The site's manifest
// starts at `/`, so an icon saved from the game opened the home page. While the
// game is open, the page points at Snow Line's own manifest (start_url
// /play-snowline) and icon, so the saved icon is the game. Closing the game
// puts the site's links back. A saved icon keeps what it copied when it was saved.
//
// This changes the links in place. New links through the route head would not
// work: the router keys head links by their attributes, so the site's links
// would stay in the page, first, next to the new ones.

const DIR = '/static/snowline'

/** Snow Line's manifest. It starts at /play-snowline, in standalone display. */
export const SNOWLINE_MANIFEST = `${DIR}/manifest.webmanifest`

/** The home screen icon on iOS (180 px). */
export const SNOWLINE_TOUCH_ICON = `${DIR}/apple-touch-icon.png`

/** The name under the icon on the home screen. */
const APP_TITLE = 'Snow Line'

/** Sets a link's href, and returns the function that puts the old one back. */
function swapHref(doc: Document, selector: string, href: string): () => void {
  const link = doc.querySelector<HTMLLinkElement>(selector)
  const before = link?.getAttribute('href') ?? null
  if (!link || before === null) return () => {}
  link.setAttribute('href', href)
  return () => link.setAttribute('href', before)
}

/**
 * Points the page at Snow Line's manifest, icon, and home screen name. Returns
 * the function that puts the page back.
 */
export function setGameAsHomeScreenApp(doc: Document = document): () => void {
  const restoreManifest = swapHref(doc, 'link[rel="manifest"]', SNOWLINE_MANIFEST)
  const restoreIcon = swapHref(doc, 'link[rel="apple-touch-icon"]', SNOWLINE_TOUCH_ICON)

  const title = doc.createElement('meta')
  title.name = 'apple-mobile-web-app-title'
  title.content = APP_TITLE
  doc.head.append(title)

  return () => {
    restoreManifest()
    restoreIcon()
    title.remove()
  }
}
