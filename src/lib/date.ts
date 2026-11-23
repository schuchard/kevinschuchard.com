import { site } from '@content/site'

export function formatDate(iso: string, options?: Intl.DateTimeFormatOptions) {
  return new Date(iso).toLocaleDateString(site.locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
    ...options,
  })
}

/** Day first, no comma: 24 Jun 2023. With `month` precision: Jun 2023. */
export function shortDate(iso: string, precision: 'day' | 'month' = 'day') {
  const month = formatDate(iso, { day: undefined, month: 'short', year: undefined })
  const year = iso.slice(0, 4)
  if (precision === 'month') return `${month} ${year}`
  const day = formatDate(iso, { day: '2-digit', month: undefined, year: undefined })
  return `${day} ${month} ${year}`
}
