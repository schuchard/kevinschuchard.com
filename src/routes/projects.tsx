import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/projects')({
  component: Page,
})

function Page() {
  return (
    <main className="container-wide py-12">
      <h1 className="text-4xl font-bold tracking-tight">Projects</h1>
    </main>
  )
}
