import { createFileRoute } from '@tanstack/react-router'
import { site } from '@content/site'

export const Route = createFileRoute('/')({
  component: Home,
})

function Home() {
  return (
    <main className="container-wide py-12">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{site.name}</h1>
      <p className="mt-3 text-lg text-fg-muted">{site.tagline}</p>
    </main>
  )
}
