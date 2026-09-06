import type { ReactNode } from 'react'

export function PageHeader({ title, lede }: { title: string; lede?: ReactNode }) {
  return (
    <header className="mb-10 border-b border-border pb-8">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
      {lede && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-fg-muted">{lede}</p>}
    </header>
  )
}
