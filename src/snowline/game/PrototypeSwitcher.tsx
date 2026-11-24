// PROTOTYPE, throwaway. Do not ship. The bar that switches the teaching
// variants (see prototype-teach.ts). Dev server only.
import { useEffect, useState } from 'react'
import { VARIANTS, setVariant, variant, type VariantKey } from './prototype-teach'

export function PrototypeSwitcher() {
  const [key, setKey] = useState<VariantKey>(() => variant() ?? 'A')
  const index = VARIANTS.findIndex((v) => v.key === key)

  function go(step: number) {
    const next = VARIANTS[(index + step + VARIANTS.length) % VARIANTS.length].key
    setVariant(next)
    setKey(next)
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null
      if (t && (t.closest('input, textarea, [contenteditable]') || t.isContentEditable)) return
      if (e.key === 'ArrowLeft') go(-1)
      if (e.key === 'ArrowRight') go(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const button: React.CSSProperties = {
    padding: '0 0.6rem',
    color: 'inherit',
    font: 'inherit',
    background: 'none',
    border: 0,
    cursor: 'pointer',
  }
  return (
    <div
      role="toolbar"
      aria-label="Prototype variants"
      onPointerUp={(e) => (e.target as HTMLElement).closest('button')?.blur()}
      style={{
        position: 'fixed',
        bottom: '0.75rem',
        left: '50%',
        zIndex: 10,
        display: 'flex',
        alignItems: 'center',
        padding: '0.35rem 0.4rem',
        borderRadius: 999,
        background: '#111',
        color: '#fff',
        font: '600 12px/1 system-ui, sans-serif',
        boxShadow: '0 4px 16px rgb(0 0 0 / 0.3)',
        transform: 'translateX(-50%)',
        pointerEvents: 'auto',
        whiteSpace: 'nowrap',
      }}
    >
      <button type="button" style={button} onClick={() => go(-1)} aria-label="Previous variant">
        ←
      </button>
      <span>
        PROTOTYPE {key} · {VARIANTS[index].name}
      </span>
      <button type="button" style={button} onClick={() => go(1)} aria-label="Next variant">
        →
      </button>
    </div>
  )
}
