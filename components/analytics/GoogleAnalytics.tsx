import Script from 'next/script'

import siteMetadata from '@/data/siteMetadata'
import { useRouter } from 'next/router'
import { useEffect } from 'react'

// https://developers.google.com/analytics/devguides/collection/gtagjs/events
export const logEvent = (action, category, label, value) => {
  window.gtag?.('event', action, {
    event_category: category,
    event_label: label,
    value: value,
  })
}

export const pageview = (url, title) => {
  window.gtag('config', siteMetadata.analytics.googleAnalyticsId, {
    page_location: url,
    page_title: title,
  })
}

const GAScript = () => {
  const router = useRouter()

  useEffect(() => {
    const handleRouteChange = (url) => {
      pageview(url, document.title)
    }
    router.events.on('routeChangeComplete', handleRouteChange)
    return () => {
      router.events.off('routeChangeComplete', handleRouteChange)
    }
  }, [router.events])

  return (
    <>
      <Script
        strategy="lazyOnload"
        src={`https://www.googletagmanager.com/gtag/js?id=${siteMetadata.analytics.googleAnalyticsId}`}
      />

      <Script strategy="lazyOnload" id="ga-script">
        {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${siteMetadata.analytics.googleAnalyticsId}', {
              page_path: window.location.pathname,
            });
        `}
      </Script>
    </>
  )
}

export default GAScript
