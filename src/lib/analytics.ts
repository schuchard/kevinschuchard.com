import type { PostHogConfig } from 'posthog-js'

/** Value of the `site` property on every event, so one PostHog project can hold several sites. */
export const ANALYTICS_SITE = 'blog'

const DEFAULT_API_HOST = 'https://us.i.posthog.com'
const DEFAULT_UI_HOST = 'https://us.posthog.com'

type AnalyticsEnv = {
  VITE_POSTHOG_KEY?: string
  VITE_POSTHOG_HOST?: string
  VITE_POSTHOG_UI_HOST?: string
}

/**
 * PostHog settings for privacy-friendly web analytics: pageviews and page leaves only,
 * cookieless, with replay, autocapture, surveys, and flags off.
 * Returns null when no project key is set, so analytics stays off.
 */
export function getPostHogConfig(
  env: AnalyticsEnv
): { key: string; options: Partial<PostHogConfig> } | null {
  const key = env.VITE_POSTHOG_KEY?.trim()
  if (!key) return null

  return {
    key,
    options: {
      api_host: env.VITE_POSTHOG_HOST?.trim() || DEFAULT_API_HOST,
      ui_host: env.VITE_POSTHOG_UI_HOST?.trim() || DEFAULT_UI_HOST,
      // Cookieless mode must also be turned on in the PostHog project settings,
      // or PostHog drops these events.
      cookieless_mode: 'always',
      capture_pageview: 'history_change',
      capture_pageleave: 'if_capture_pageview',
      respect_dnt: true,
      autocapture: false,
      disable_session_recording: true,
      disable_surveys: true,
      disable_product_tours: true,
      disable_conversations: true,
      disable_web_experiments: true,
      advanced_disable_flags: true,
    },
  }
}
