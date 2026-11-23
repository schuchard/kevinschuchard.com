import { describe, expect, it } from 'vitest'
import { formatDate, shortDate } from './date'

describe('shortDate', () => {
  it('puts the day first, with no comma', () => {
    expect(shortDate('2023-06-04T00:00:00.000Z')).toBe('04 Jun 2023')
  })

  it('drops the day at month precision', () => {
    expect(shortDate('2023-06-01', 'month')).toBe('Jun 2023')
  })
})

describe('formatDate', () => {
  it('formats an ISO date in the site locale', () => {
    expect(formatDate('2023-06-24T00:00:00.000Z')).toBe('June 24, 2023')
  })
})
