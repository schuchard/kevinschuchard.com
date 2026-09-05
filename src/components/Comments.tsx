import { useEffect, useRef } from 'react'

const config = {
  repo: import.meta.env.VITE_GISCUS_REPO,
  repoId: import.meta.env.VITE_GISCUS_REPO_ID,
  category: import.meta.env.VITE_GISCUS_CATEGORY,
  categoryId: import.meta.env.VITE_GISCUS_CATEGORY_ID,
}

export const commentsEnabled = Boolean(
  config.repo && config.repoId && config.category && config.categoryId
)

/** giscus comments. Renders nothing unless the VITE_GISCUS_* variables are set. */
export function Comments() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = ref.current
    if (!commentsEnabled || !host || host.childElementCount > 0) return
    const dark = document.documentElement.classList.contains('dark')
    const script = document.createElement('script')
    script.src = 'https://giscus.app/client.js'
    script.async = true
    script.crossOrigin = 'anonymous'
    Object.entries({
      'data-repo': config.repo!,
      'data-repo-id': config.repoId!,
      'data-category': config.category!,
      'data-category-id': config.categoryId!,
      'data-mapping': 'pathname',
      'data-strict': '1',
      'data-reactions-enabled': '1',
      'data-emit-metadata': '0',
      'data-input-position': 'top',
      'data-theme': dark ? 'transparent_dark' : 'light',
      'data-lang': 'en',
    }).forEach(([k, v]) => script.setAttribute(k, v))
    host.appendChild(script)

    // keep giscus in sync with the theme toggle
    const observer = new MutationObserver(() => {
      const iframe = host.querySelector<HTMLIFrameElement>('iframe.giscus-frame')
      const theme = document.documentElement.classList.contains('dark')
        ? 'transparent_dark'
        : 'light'
      iframe?.contentWindow?.postMessage({ giscus: { setConfig: { theme } } }, 'https://giscus.app')
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  if (!commentsEnabled) return null
  return <div ref={ref} className="mt-12" />
}
