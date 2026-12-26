import { describe, it, expect } from 'vitest'
import { LIBRARY } from './library'
import { horoscope } from './horoscope'
import { vedicReports, westernReports } from './reports'
import { vedicChart, westernChart } from './astro/charts'
import { eventsBetween, icsFor } from './events'
import { chaldean } from './numerology'

const B = { year: 1990, month: 6, day: 15, hour: 10, minute: 0, zone: 'Asia/Kolkata', lat: 28.6139, lon: 77.209 }
const clean = (x: unknown) => expect(JSON.stringify(x)).not.toMatch(/undefined|NaN|\[object/)

describe('library', () => {
  it('has unique ids and working related links', () => {
    const ids = new Set(LIBRARY.map(a => a.id))
    expect(ids.size).toBe(LIBRARY.length)
    for (const a of LIBRARY) for (const r of a.related) expect(ids.has(r), r).toBe(true)
    clean(LIBRARY)
  })
})
describe('readings', () => {
  it('horoscopes for every period and tradition have content and no gaps', () => {
    for (const period of ['day', 'week', 'month', 'year'] as const) for (const tradition of ['western', 'vedic'] as const) {
      const r = horoscope({ period, start: new Date('2027-01-01T12:00:00Z'), tradition, ayanamsa: 'lahiri', sign: 3, natal: westernChart(B) })
      expect(r.length).toBe(7); expect(r.flatMap(x => x.lines).length).toBeGreaterThan(3); clean(r)
    }
  })
  it('reports cover eight Vedic and seven Western areas', () => {
    const v = vedicReports(vedicChart(B)), w = westernReports(westernChart(B))
    expect(v.length).toBe(8); expect(w.length).toBe(7); clean(v); clean(w)
    clean(westernReports(westernChart({ ...B, hour: undefined, minute: undefined })))
  })
})
describe('calendar', () => {
  it('finds the December 2020 Jupiter–Saturn conjunction and the March equinox Sun ingress', () => {
    const c = eventsBetween(new Date('2020-12-01T00:00:00Z'), new Date('2021-01-01T00:00:00Z')).find(e => e.title === 'Jupiter–Saturn conjunction')!
    expect(c.date.toISOString().slice(0, 10)).toBe('2020-12-21')
    const i = eventsBetween(new Date('2024-03-15T00:00:00Z'), new Date('2024-03-25T00:00:00Z')).find(e => e.title === 'Sun enters Aries')!
    expect(i.date.toISOString().slice(0, 13)).toBe('2024-03-20T03')
  })
  it('writes a calendar file with escaped text and an alarm', () => {
    const s = icsFor({ id: 'x', title: 'A, B', date: new Date('2027-01-01T00:00:00Z'), detail: 'one\ntwo' })
    expect(s).toContain('SUMMARY:A\\, B'); expect(s).toContain('DESCRIPTION:one\\ntwo'); expect(s).toContain('BEGIN:VALARM'); expect(s).toContain('DTSTART:20270101T000000Z')
  })
})
describe('Chaldean numerology', () => it('uses its own letter table', () => expect(chaldean('FHP').compound).toBe(8 + 5 + 8)))
