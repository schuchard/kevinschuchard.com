import { describe, expect, it } from 'vitest'
import type { Talk } from '@content/speaking'
import type { WorkEntry } from '@content/work'
import { buildTimeline, describeTalk, parseTimelineView, timelineView, workMeta } from './timeline'

const director: WorkEntry = { title: 'Director', org: 'Acme', from: '2020-10' }
const client: WorkEntry = {
  title: 'Lead',
  org: 'Client Co',
  client: true,
  from: '2023-06',
  until: '2025-12',
}
const first: WorkEntry = {
  title: 'Engineer',
  org: 'Acme',
  from: '2015-06',
  until: '2016-05',
  detail: 'Acme, joined 2015',
}

function talk(title: string, date: string, extra: Partial<Talk> = {}): Talk {
  return { title, description: '', date, ...extra }
}

const input = {
  work: [director, client, first],
  projects: [
    { title: 'Tool', description: '', href: 'https://tool.test', tech: [], created: '2024-04' },
  ],
  posts: [{ slug: '2023-06-24-post', title: 'A post', date: '2023-06-24T00:00:00.000Z' }],
  talks: [
    talk('RMA - Schematics: An Untapped Frontier', '2019-03-27T00:00:00.000Z'),
    talk('NgConf - Schematics: An Untapped Frontier', '2019-05-02T00:00:00.000Z', {
      links: [
        { title: 'Slides', url: 'https://slides.test', kind: 'slides' },
        { title: 'Video', url: 'https://video.test', kind: 'video' },
      ],
    }),
    talk('Show - podcast guest on Schematics', '2019-01-01T00:00:00.000Z'),
    talk('Other - Podcast guest on Schematics', '2019-02-01T00:00:00.000Z'),
  ],
}

describe('buildTimeline', () => {
  const entries = buildTimeline(input)

  it('lists every kind newest first', () => {
    expect(entries.map((e) => e.date.slice(0, 7))).toEqual([
      '2024-04',
      '2023-06',
      '2023-06',
      '2020-10',
      '2019-05',
      '2019-02',
      '2019-01',
      '2015-06',
    ])
  })

  it('makes one row of a talk given at several events, named after the lead event', () => {
    const schematics = entries.filter((e) => e.title === 'Schematics: An Untapped Frontier')
    expect(schematics).toHaveLength(1)
    expect(schematics[0]).toMatchObject({
      detail: 'ng-conf',
      date: '2019-05-02T00:00:00.000Z',
      label: 'Talk',
      href: 'https://video.test',
    })
  })

  it('keeps each podcast appearance as its own row', () => {
    expect(entries.filter((e) => e.label === 'Podcast')).toHaveLength(2)
  })

  it('marks the current role', () => {
    expect(entries.filter((e) => e.ongoing).map((e) => e.title)).toEqual(['Director'])
  })
})

describe('timelineView', () => {
  const entries = buildTimeline(input)

  it('shows everything when no view is chosen', () => {
    expect(timelineView(entries, undefined)).toBe(entries)
  })

  it('lists the current role first in the Work view, then by date', () => {
    expect(timelineView(entries, 'work').map((e) => e.title)).toEqual([
      'Director',
      'Lead',
      'Engineer',
    ])
  })

  it('ignores a value that is not a view', () => {
    expect(parseTimelineView('all')).toBeUndefined()
    expect(parseTimelineView('talk')).toBe('talk')
  })
})

describe('workMeta', () => {
  it('names the employer on a client engagement', () => {
    expect(workMeta(client)).toEqual({ label: 'Briebug client', detail: 'Client Co, 2023–2025' })
  })

  it('shows a current role as running to now', () => {
    expect(workMeta(director)).toEqual({ label: 'Role', detail: 'Acme, 2020–now' })
  })

  it('uses the detail override', () => {
    expect(workMeta(first).detail).toBe('Acme, joined 2015')
  })
})

describe('describeTalk', () => {
  it('splits the event from the topic and names known events', () => {
    expect(
      describeTalk(
        talk('RMA - testing: the good parts', '2018-01-01T00:00:00.000Z', {
          location: { city: 'Denver', state: 'CO' },
        })
      )
    ).toEqual({
      topic: 'Testing: the good parts',
      event: 'Rocky Mountain Angular',
      place: 'Denver, CO',
    })
  })

  it('uses the city when the title names no event', () => {
    expect(
      describeTalk(
        talk('Angular Crash Course', '2019-09-04T00:00:00.000Z', {
          location: { city: 'Lakewood', state: 'Colorado' },
        })
      )
    ).toEqual({ topic: 'Angular Crash Course', event: 'Lakewood, Colorado', place: '' })
  })
})
