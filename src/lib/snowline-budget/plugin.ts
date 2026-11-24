import type { Plugin } from 'vite'

/**
 * Keeps Snow Line off the home page's first load. The game must load only on
 * hover, focus, or click of the rule (see src/snowline/README.md), so the
 * client build fails when:
 *
 * - a module from `src/snowline/game/` is in a chunk the home page loads first, or
 * - the Snow Line code in those chunks grows past `BUDGET_BYTES`.
 *
 * The first load is the client entry, the home route's chunks, and the chunk
 * with the trigger, and every chunk they import statically. Sizes are rendered
 * bytes before minifying, as Rolldown reports them.
 */
export type BundleChunk = {
  fileName: string
  isEntry: boolean
  /** Chunks this one imports statically (file names). */
  imports: readonly string[]
  /** Module id to rendered bytes. */
  modules: Readonly<Record<string, number>>
}

/** About 25% over the 6.5 KB the trigger, its address parser, and the analytics adapter take today. */
export const BUDGET_BYTES = 8 * 1024

const SNOWLINE = '/src/snowline/'
const GAME = '/src/snowline/game/'
const TRIGGER = '/src/snowline/embed/SnowLine.tsx'
const HOME_ROUTE = '/src/routes/index.tsx'

/** A module id without its query (route splitting adds `?tsr-split=…`). */
const path = (id: string) => id.split('?')[0]

/** The chunks the home page loads before anyone touches the rule. */
export function firstLoadChunks(chunks: readonly BundleChunk[]): BundleChunk[] {
  const byName = new Map(chunks.map((c) => [c.fileName, c]))
  const has = (c: BundleChunk, file: string) =>
    Object.keys(c.modules).some((id) => path(id).endsWith(file))
  const seen = new Set<string>()
  const queue = chunks.filter((c) => c.isEntry || has(c, HOME_ROUTE) || has(c, TRIGGER))
  while (queue.length > 0) {
    const chunk = queue.pop()!
    if (seen.has(chunk.fileName)) continue
    seen.add(chunk.fileName)
    for (const name of chunk.imports) {
      const next = byName.get(name)
      if (next) queue.push(next)
    }
  }
  return chunks.filter((c) => seen.has(c.fileName))
}

/** What is wrong with the first load, or nothing. */
export function checkSnowlineBudget(
  chunks: readonly BundleChunk[],
  budget = BUDGET_BYTES
): string[] {
  const first = firstLoadChunks(chunks)
  const snow = first.flatMap((c) =>
    Object.entries(c.modules)
      .filter(([id]) => path(id).includes(SNOWLINE))
      .map(([id, bytes]) => ({
        id: path(id).slice(path(id).indexOf(SNOWLINE) + 1),
        bytes,
        chunk: c.fileName,
      }))
  )
  if (!snow.some((m) => `/${m.id}`.endsWith(TRIGGER))) {
    return [
      `Snow Line budget: the trigger (${TRIGGER.slice(1)}) is not on the home page's first load. ` +
        'If it moved, update src/lib/snowline-budget/plugin.ts so this check still finds it.',
    ]
  }
  const errors: string[] = []
  for (const m of snow.filter((m) => `/${m.id}`.startsWith(GAME))) {
    errors.push(
      `Snow Line budget: ${m.id} is in ${m.chunk}, which the home page loads first. ` +
        'The game must load lazily, from the trigger only.'
    )
  }
  const total = snow.reduce((sum, m) => sum + m.bytes, 0)
  if (total > budget) {
    const list = snow
      .sort((a, b) => b.bytes - a.bytes)
      .map((m) => `  ${m.bytes} ${m.id}`)
      .join('\n')
    errors.push(
      `Snow Line budget: ${total} bytes of Snow Line code on the home page's first load, over the ${budget} byte budget:\n${list}`
    )
  }
  return errors
}

export function snowlineBudget(): Plugin {
  return {
    name: 'site:snowline-budget',
    applyToEnvironment: (env) => env.name === 'client',
    generateBundle(_options, bundle) {
      if (this.environment.mode !== 'build') return
      const chunks: BundleChunk[] = []
      for (const out of Object.values(bundle)) {
        if (out.type !== 'chunk') continue
        chunks.push({
          fileName: out.fileName,
          isEntry: out.isEntry,
          imports: out.imports,
          modules: Object.fromEntries(
            Object.entries(out.modules).map(([id, m]) => [id, m.renderedLength])
          ),
        })
      }
      const errors = checkSnowlineBudget(chunks)
      if (errors.length > 0) this.error(errors.join('\n'))
    },
  }
}
