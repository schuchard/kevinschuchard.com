import { describe, expect, it } from 'vitest'
import { checkSnowlineBudget, firstLoadChunks, type BundleChunk } from './plugin'

const root = '/repo/src'

/** The shape of today's client build, cut down. */
function build(overrides: Partial<Record<string, Partial<BundleChunk>>> = {}): BundleChunk[] {
  const chunks: BundleChunk[] = [
    {
      fileName: 'index.js',
      isEntry: true,
      imports: ['jsx.js'],
      modules: {
        '/repo/node_modules/react-dom/index.js': 170_000,
        [`${root}/snowline/embed/SnowLine.tsx`]: 5_900,
        [`${root}/snowline/embed/search.ts`]: 310,
        [`${root}/snowline/core/course-code.ts`]: 210,
      },
    },
    {
      fileName: 'jsx.js',
      isEntry: false,
      imports: [],
      modules: { '/repo/node_modules/react/jsx.js': 8_000 },
    },
    {
      fileName: 'routes.js',
      isEntry: false,
      imports: ['jsx.js'],
      modules: { [`${root}/routes/index.tsx?tsr-split=component`]: 900 },
    },
    {
      fileName: 'SnowLineGame.js',
      isEntry: false,
      imports: ['palette.js'],
      modules: {
        [`${root}/snowline/game/SnowLineGame.tsx`]: 11_800,
        [`${root}/snowline/game/engine.ts`]: 16_000,
      },
    },
    {
      fileName: 'palette.js',
      isEntry: false,
      imports: [],
      modules: { [`${root}/snowline/game/draw.ts`]: 13_500 },
    },
    {
      fileName: 'about.js',
      isEntry: false,
      imports: ['jsx.js'],
      modules: { [`${root}/routes/about.tsx`]: 2_000 },
    },
  ]
  return chunks.map((c) => ({ ...c, ...overrides[c.fileName] }))
}

describe('firstLoadChunks', () => {
  it('takes the entry, the home route, and what they import statically, not the lazy game', () => {
    expect(firstLoadChunks(build()).map((c) => c.fileName)).toEqual([
      'index.js',
      'jsx.js',
      'routes.js',
    ])
  })
})

describe('checkSnowlineBudget', () => {
  it('passes when only the trigger is on the first load', () => {
    expect(checkSnowlineBudget(build())).toEqual([])
  })

  it('fails when the home route imports a game module statically', () => {
    const errors = checkSnowlineBudget(
      build({ 'routes.js': { imports: ['jsx.js', 'palette.js'] } })
    )
    expect(errors).toHaveLength(2)
    expect(errors[0]).toContain('snowline/game/draw.ts is in palette.js')
    expect(errors[1]).toContain('over the 8192 byte budget')
  })

  it('fails when the trigger grows past the budget', () => {
    const errors = checkSnowlineBudget(build(), 6_000)
    expect(errors).toHaveLength(1)
    expect(errors[0]).toMatch(/6420 bytes .* over the 6000 byte budget/)
  })

  it('fails when it cannot find the trigger, so it never passes by finding nothing', () => {
    const chunks = build({
      'index.js': { modules: { '/repo/node_modules/react-dom/index.js': 170_000 } },
    })
    expect(checkSnowlineBudget(chunks)[0]).toContain('is not on the home page')
  })
})
