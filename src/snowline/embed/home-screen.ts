// Add to Home Screen on iOS saves the manifest's `start_url` and `name`, not the
// address in the bar or the page title, and takes the icon from
// `apple-touch-icon`. While the game is open, the page gets Snow Line's manifest
// (start_url /play-snowline) and icon, so the saved icon is the game.
//
// Safari reads a page's manifest once and keeps it for the life of the document
// (WebKit's DocumentLoader::loadApplicationManifest). A changed href is not read
// again. If the page has no manifest link, Safari keeps nothing and looks again
// next time. So the site has no manifest link of its own, and the game adds
// Snow Line's link when it opens. If Safari read it while the game was open, it
// keeps it after the game closes, until the page loads again.
//
// The touch icon and the title are read when the share sheet opens, so they can
// change in place. This changes the DOM directly. New links through the route
// head would not work: the router keys head links by their attributes, so the
// site's touch icon would stay in the page, first, next to the new one.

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
 * Gives the page Snow Line's manifest, icon, and home screen name. Returns the
 * function that takes them away again.
 */
export function setGameAsHomeScreenApp(doc: Document = document): () => void {
  const manifest = doc.createElement('link')
  manifest.rel = 'manifest'
  manifest.href = SNOWLINE_MANIFEST
  doc.head.append(manifest)

  const restoreIcon = swapHref(doc, 'link[rel="apple-touch-icon"]', SNOWLINE_TOUCH_ICON)

  const title = doc.createElement('meta')
  title.name = 'apple-mobile-web-app-title'
  title.content = APP_TITLE
  doc.head.append(title)

  return () => {
    manifest.remove()
    restoreIcon()
    title.remove()
  }
}
