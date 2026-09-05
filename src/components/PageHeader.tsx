import type { ReactNode } from 'react'

export function PageHeader({ title, lede }: { title: string; lede?: ReactNode }) {
  return (
    <header className="border-border mb-10 border-b pb-8">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
      {lede && <p className="text-fg-muted mt-4 max-w-2xl text-lg leading-relaxed">{lede}</p>}
    </header>
  )
}
