import { describe, expect, it } from 'vitest'
import { getPostHogConfig } from './analytics'

describe('getPostHogConfig', () => {
  it('returns null when no key is set', () => {
    expect(getPostHogConfig({})).toBeNull()
    expect(getPostHogConfig({ VITE_POSTHOG_KEY: '  ' })).toBeNull()
  })

  it('uses the US PostHog hosts by default', () => {
    const config = getPostHogConfig({ VITE_POSTHOG_KEY: 'phc_test' })
    expect(config?.key).toBe('phc_test')
    expect(config?.options.api_host).toBe('https://us.i.posthog.com')
    expect(config?.options.ui_host).toBe('https://us.posthog.com')
  })

  it('sends events to the reverse proxy when a host is set', () => {
    const config = getPostHogConfig({
      VITE_POSTHOG_KEY: 'phc_test',
      VITE_POSTHOG_HOST: 'https://e.kevinschuchard.com',
    })
    expect(config?.options.api_host).toBe('https://e.kevinschuchard.com')
  })

  it('captures pageviews cookieless with replay and autocapture off', () => {
    const options = getPostHogConfig({ VITE_POSTHOG_KEY: 'phc_test' })?.options
    expect(options).toMatchObject({
      cookieless_mode: 'always',
      capture_pageview: 'history_change',
      autocapture: false,
      disable_session_recording: true,
    })
  })
})
