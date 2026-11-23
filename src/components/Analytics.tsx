import { useEffect } from 'react'
import { ANALYTICS_SITE, getPostHogConfig } from '@/lib/analytics'

/**
 * PostHog web analytics. Renders nothing. Loads posthog-js in the browser after the page
 * is idle, and only when VITE_POSTHOG_KEY is set at build time.
 */
export function Analytics() {
  useEffect(() => {
    const config = getPostHogConfig(import.meta.env)
    if (!config) return

    let cancelled = false
    const start = () => {
      void import('posthog-js').then(({ default: posthog }) => {
        if (cancelled || posthog.__loaded) return
        posthog.init(config.key, config.options)
        posthog.register({ site: ANALYTICS_SITE })
      })
    }

    // Safari has no requestIdleCallback.
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(start, { timeout: 3000 })
      return () => {
        cancelled = true
        window.cancelIdleCallback(id)
      }
    }
    const id = window.setTimeout(start, 1)
    return () => {
      cancelled = true
      window.clearTimeout(id)
    }
  }, [])

  return null
}
