import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/speaking')({
  component: Page,
})

function Page() {
  return (
    <main className="container-wide py-12">
      <h1 className="text-4xl font-bold tracking-tight">Speaking</h1>
    </main>
  )
}
