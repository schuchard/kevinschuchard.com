import { describe, expect, it } from 'vitest'
import { createInput, holdForStep, pushEdge } from './input'

describe('input timeline', () => {
  it('applies a release on the step that starts nearest to it, not at the frame', () => {
    const input = createInput()
    pushEdge(input, 0, true)
    pushEdge(input, 11, false)
    // One 16 ms frame in two 8 ms steps: 0-8 and 8-16.
    expect(holdForStep(input, 0, 8)).toBe(true)
    expect(holdForStep(input, 8, 8)).toBe(false)
  })

  it('keeps a change after the middle of a step for the next step', () => {
    const input = createInput()
    pushEdge(input, 5, true)
    expect(holdForStep(input, 0, 8)).toBe(false)
    expect(holdForStep(input, 8, 8)).toBe(true)
  })

  it('keeps changes from after the frame for the next frame', () => {
    const input = createInput()
    pushEdge(input, 100, true)
    expect(holdForStep(input, 0, 8)).toBe(false)
    expect(input.edges).toHaveLength(1)
    expect(holdForStep(input, 100, 8)).toBe(true)
  })

  it('holds a step for a tap that goes down and up inside it', () => {
    const input = createInput()
    pushEdge(input, 1, true)
    pushEdge(input, 2, false)
    expect(holdForStep(input, 0, 8)).toBe(true)
    expect(holdForStep(input, 8, 8)).toBe(false)
  })

  it('ignores changes that change nothing', () => {
    const input = createInput()
    pushEdge(input, 1, false)
    pushEdge(input, 2, true)
    pushEdge(input, 3, true)
    expect(input.edges).toEqual([{ t: 2, down: true }])
  })

  it('never lets time go backwards', () => {
    const input = createInput()
    pushEdge(input, 10, true)
    pushEdge(input, 4, false)
    expect(input.edges.map((e) => e.t)).toEqual([10, 10])
  })
})
