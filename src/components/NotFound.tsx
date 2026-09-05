import { Link } from '@tanstack/react-router'

export function NotFound() {
  return (
    <main id="main" className="container-prose py-24 text-center">
      <p className="text-fg-muted text-sm font-medium tracking-widest uppercase">404</p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight">Nothing here</h1>
      <p className="text-fg-muted mt-4">That page does not exist or has moved.</p>
      <Link
        to="/"
        className="bg-accent hover:bg-accent-hover mt-8 inline-block rounded-md px-5 py-2.5 text-sm font-medium text-white transition-colors"
      >
        Back home
      </Link>
    </main>
  )
}
