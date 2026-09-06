import { describe, expect, it } from 'vitest'
import { formatDate } from './date'

describe('formatDate', () => {
  it('formats an ISO date in the site locale', () => {
    expect(formatDate('2023-06-24T00:00:00.000Z')).toBe('June 24, 2023')
  })
})
