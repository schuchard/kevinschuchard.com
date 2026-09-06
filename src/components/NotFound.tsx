import { Link } from '@tanstack/react-router'

export function NotFound() {
  return (
    <main id="main" className="container-prose py-24 text-center">
      <p className="text-sm font-medium tracking-widest text-fg-muted uppercase">404</p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight">Nothing here</h1>
      <p className="mt-4 text-fg-muted">That page does not exist or has moved.</p>
      <Link
        to="/"
        className="mt-8 inline-block rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
      >
        Back home
      </Link>
    </main>
  )
}
