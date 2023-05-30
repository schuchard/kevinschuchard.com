import { useEffect } from 'react'

export function useUnregisterServiceWorker() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then((registration) => {
        if (registration) {
          registration.unregister()
        }
      })
    }
  }, [])
}
