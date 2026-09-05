import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/about')({
  component: Page,
})

function Page() {
  return (
    <main className="container-wide py-12">
      <h1 className="text-4xl font-bold tracking-tight">About</h1>
    </main>
  )
}
