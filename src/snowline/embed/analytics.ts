// Snow Line's product events on this site, sent through the PostHog instance
// that the site's Analytics component starts. The game only calls the `track`
// it is given; this adapter is the site's. When analytics is off (no project
// key, Do Not Track, or not loaded yet), nothing is sent.
import type { PostHog } from 'posthog-js'

let posthog: PostHog | null = null

/** Picks up the site's PostHog instance. Call when the game opens. */
export function connectAnalytics() {
  if (posthog || !import.meta.env.VITE_POSTHOG_KEY) return
  void import('posthog-js')
    .then((m) => {
      posthog = m.default
    })
    .catch(() => {})
}

/**
 * Sends one event. `leaving` sends it with a beacon, so it still goes out
 * while the page closes.
 */
export function track(event: string, props: Record<string, unknown>, leaving = false) {
  if (!posthog?.__loaded) return
  posthog.capture(event, props, leaving ? { transport: 'sendBeacon' } : undefined)
}
