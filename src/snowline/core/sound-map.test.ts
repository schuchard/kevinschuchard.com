import { describe, expect, it } from 'vitest'
import {
  airWindLevel,
  chainNote,
  flowNote,
  landingLevel,
  windFrequency,
  windLevel,
} from './sound-map'

describe('chainNote', () => {
  it('climbs one note for each perfect release in the chain', () => {
    expect(chainNote(2)).toBeGreaterThan(chainNote(1))
    expect(chainNote(5)).toBeGreaterThan(chainNote(4))
  })

  it('stays in range at the ends', () => {
    expect(chainNote(0)).toBe(chainNote(1))
    expect(chainNote(99)).toBe(chainNote(8))
  })
})

describe('wind', () => {
  it('is silent when slow and full when fast', () => {
    expect(windLevel(100)).toBe(0)
    expect(windLevel(2000)).toBe(1)
  })

  it('gets louder and brighter with speed', () => {
    expect(windLevel(800)).toBeGreaterThan(windLevel(400))
    expect(windFrequency(800)).toBeGreaterThan(windFrequency(400))
  })
})

describe('landingLevel', () => {
  it('is louder after a longer jump, within limits', () => {
    expect(landingLevel(40)).toBeGreaterThan(landingLevel(5))
    expect(landingLevel(0)).toBe(0.3)
    expect(landingLevel(500)).toBe(1)
  })
})

describe('airWindLevel', () => {
  const speed = 1000

  it('goes nearly silent at the top of a jump', () => {
    expect(airWindLevel(speed, 0, 400)).toBeLessThan(windLevel(speed) * 0.15)
  })

  it('stays loud through a small hop, so bumps do not flutter', () => {
    expect(airWindLevel(speed, 120, 8)).toBeGreaterThan(windLevel(speed) * 0.9)
  })

  it('fades the higher you climb', () => {
    expect(airWindLevel(speed, 300, 150)).toBeLessThan(airWindLevel(speed, 300, 40))
  })

  it('is quieter rising than falling', () => {
    expect(airWindLevel(speed, 400, 300)).toBeLessThan(airWindLevel(speed, -400, 300))
  })

  it('comes back with the fall speed, and swells near the ground', () => {
    expect(airWindLevel(speed, -900, 400)).toBeGreaterThan(airWindLevel(speed, -300, 400))
    expect(airWindLevel(speed, -300, 20)).toBeGreaterThan(airWindLevel(speed, -300, 400))
  })

  it('is back to full on a fast dive into the ground', () => {
    expect(airWindLevel(speed, -1200, 10)).toBeCloseTo(windLevel(speed))
  })
})

it('gives Flow a repeating phrase with rests, lower dives and higher flights', () => {
  expect(flowNote(0, 0, false)).toBe(flowNote(16, 0, false))
  expect(flowNote(2, 200, false)).toBeNull()
  expect(flowNote(3, 200, false)).toBe(flowNote(3, 0, false)! * 2)
  expect(flowNote(3, 200, true)).toBe(flowNote(3, 0, false)! / 2)
})
