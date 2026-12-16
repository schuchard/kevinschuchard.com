import { describe, expect, it } from 'vitest'
import { MAX_SLOPE, START_FLAT, createTerrain, seededRandom, terrainFromPoints } from './terrain'

describe('seededRandom', () => {
  it('gives the same numbers for the same seed', () => {
    const a = seededRandom(7)
    const b = seededRandom(7)
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
  })
})

describe('terrainFromPoints', () => {
  const t = terrainFromPoints([
    { x: 0, y: 0 },
    { x: 200, y: 100 },
    { x: 400, y: -100 },
  ])

  it('passes through every point, flat at each one', () => {
    expect(t.heightAt(0)).toBeCloseTo(0)
    expect(t.heightAt(200)).toBeCloseTo(100)
    expect(t.heightAt(400)).toBeCloseTo(-100)
    expect(t.slopeAt(200)).toBeCloseTo(0)
  })

  it('is half a cosine between points', () => {
    expect(t.heightAt(100)).toBeCloseTo(50)
    expect(t.slopeAt(100)).toBeCloseTo((100 * Math.PI) / 400)
    expect(t.bendAt(100)).toBeCloseTo(0)
  })

  it('bends away at a peak and up in a valley', () => {
    expect(t.bendAt(199)).toBeLessThan(0)
    expect(t.bendAt(201)).toBeLessThan(0)
    expect(t.bendAt(399)).toBeGreaterThan(0)
  })

  it('says how far down a downhill a point is', () => {
    expect(t.downhillAt(100)).toBeNull()
    expect(t.downhillAt(250)).toBeCloseTo(0.25)
    expect(t.downhillAt(900)).toBeNull()
  })

  it('stays flat outside the points', () => {
    expect(t.heightAt(-40)).toBe(0)
    expect(t.heightAt(900)).toBe(-100)
    expect(t.slopeAt(900)).toBe(0)
  })

  it('has a slope that matches its height', () => {
    for (const x of [30, 170, 260, 333]) {
      const numeric = (t.heightAt(x + 0.01) - t.heightAt(x - 0.01)) / 0.02
      expect(t.slopeAt(x)).toBeCloseTo(numeric, 3)
    }
  })
})

describe('createTerrain', () => {
  const far = 80_000

  it('starts on the flat baseline, then goes down', () => {
    const t = createTerrain(1)
    for (let x = -500; x <= START_FLAT; x += 20) expect(t.heightAt(x)).toBe(0)
    expect(t.slopeAt(START_FLAT + 50)).toBeLessThan(0)
  })

  it('builds the same course for the same seed', () => {
    const a = createTerrain(42)
    const b = createTerrain(42)
    a.indexAt(far)
    b.indexAt(far)
    expect(a.points).toEqual(b.points)
  })

  it('never makes a slope steeper than the limit', () => {
    for (const seed of [1, 2, 3, 99, 1234]) {
      const t = createTerrain(seed)
      t.indexAt(far)
      for (let i = 1; i < t.points.length - 1; i++) {
        const a = t.points[i]
        const b = t.points[i + 1]
        expect(b.x).toBeGreaterThan(a.x)
        expect((Math.PI * Math.abs(b.y - a.y)) / (2 * (b.x - a.x))).toBeLessThanOrEqual(
          MAX_SLOPE + 1e-9
        )
      }
    }
  })

  it('mixes rolling hills with bumpy descents, long descents, and big jumps', () => {
    const kinds = new Set<string>()
    for (const seed of [1, 2, 3]) {
      const t = createTerrain(seed)
      t.indexAt(far)
      expect(t.runs[0].kind).toBe('rolling')
      const rolling = t.runs.filter((r) => r.kind === 'rolling').length
      // Rolling hills stay the core rhythm.
      expect(rolling).toBeGreaterThan(t.runs.length * 0.25)
      t.runs.forEach((r, i) => {
        kinds.add(r.kind)
        if (i > 0 && r.kind === 'jump') expect(t.runs[i - 1].kind).not.toBe('jump')
      })
    }
    expect([...kinds].sort()).toEqual(['bumps', 'descent', 'flight', 'glide', 'jump', 'rolling'])
  })

  it('spaces the big drops apart and leads into each with two long bowls', () => {
    for (let seed = 0; seed < 40; seed++) {
      const t = createTerrain(seed)
      t.indexAt(far)
      const flights = t.runs.flatMap((r, i) => (r.kind === 'flight' ? [i] : []))
      expect(flights.length).toBeGreaterThan(1)
      expect(t.runs[flights[0]].x).toBeLessThan(13000)
      flights.forEach((i, j) => {
        expect(t.runs[i - 1].kind).toBe('glide')
        if (j) expect(i - flights[j - 1]).toBeGreaterThanOrEqual(6)
        const start = t.indexAt(t.runs[i].x)
        const [valley, lip, landing] = t.points.slice(start + 1, start + 4)
        expect(lip.y - valley.y).toBeGreaterThanOrEqual(250)
        expect(lip.y - landing.y).toBeGreaterThanOrEqual(640)
        expect(landing.x - lip.x).toBeGreaterThanOrEqual(1850)
      })
    }
  })

  it('trends downhill', () => {
    for (const seed of [1, 2, 3]) {
      const t = createTerrain(seed)
      expect(t.baseAt(40_000)).toBeLessThan(t.baseAt(5_000) - 1000)
    }
  })

  it('has a smooth overall height for the camera', () => {
    const t = createTerrain(4)
    t.indexAt(far)
    for (let x = START_FLAT; x < 60_000; x += 25) {
      expect(Math.abs(t.baseAt(x + 25) - t.baseAt(x))).toBeLessThan(40)
    }
  })
})
