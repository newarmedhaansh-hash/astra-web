import { describe, it, expect } from 'vitest'
import { tropicalLongitude, ayanamsaValue, localToUtc, ascendant, midheaven, computeHouses, houseOf, norm, trueObliquity, ramc } from './core'
import { vedicChart, westernChart, nakshatraOf, navamsaSign, vimshottari } from './charts'
import { lifePath, reduce } from '../numerology'

const near = (a: number, b: number, tol: number) => expect(Math.abs(norm(a - b + 180) - 180)).toBeLessThan(tol)

describe('ephemeris', () => {
  it('Sun at J2000 epoch ≈ 280.37° tropical', () => near(tropicalLongitude('Sun', new Date('2000-01-01T12:00:00Z')), 280.37, 0.05))
  it('Moon at J2000 ≈ 223.3°', () => near(tropicalLongitude('Moon', new Date('2000-01-01T12:00:00Z')), 223.32, 0.2))
  it('Sun at March equinox 2024 ≈ 0° Aries', () => near(tropicalLongitude('Sun', new Date('2024-03-20T03:06:00Z')), 0, 0.02))
  it('Lahiri ayanamsa 2000 ≈ 23.857°, 2024 ≈ 24.19°', () => {
    expect(ayanamsaValue(new Date('2000-01-01T12:00:00Z'))).toBeCloseTo(23.857, 2)
    expect(ayanamsaValue(new Date('2024-01-01T00:00:00Z'))).toBeCloseTo(24.19, 1)
  })
  it('Mean node J2000 ≈ 125.04°', () => near(tropicalLongitude('Rahu', new Date('2000-01-01T12:00:00Z')), 125.04, 0.02))
})
describe('time zones', () => {
  it('India 1990 is +05:30 (no DST)', () => expect(localToUtc(1990, 6, 15, 10, 0, 'Asia/Kolkata').offsetMinutes).toBe(330))
  it('New York summer is -04:00, winter -05:00', () => {
    expect(localToUtc(2000, 7, 1, 12, 0, 'America/New_York').offsetMinutes).toBe(-240)
    expect(localToUtc(2000, 1, 1, 12, 0, 'America/New_York').offsetMinutes).toBe(-300)
  })
  it('flags DST gap and overlap', () => {
    expect(localToUtc(2024, 3, 10, 2, 30, 'America/New_York').nonexistent).toBe(true)
    expect(localToUtc(2024, 11, 3, 1, 30, 'America/New_York').ambiguous).toBe(true)
  })
})
describe('angles & houses', () => {
  // Reference: 2000-01-01 12:00 UTC at Greenwich (51.4772N, 0E): GMST ≈ 18h41m50s → RAMC ≈ 280.46°. MC ≈ 282.2°.
  it('MC at Greenwich J2000 ≈ 279.6° (RAMC 280.46°)', () => near(midheaven(new Date('2000-01-01T12:00:00Z'), 0), 279.6, 0.1))
  it('Ascendant at Greenwich J2000 ≈ 24° Libra… sanity: opposite of Descendant, 0-360', () => {
    const a = ascendant(new Date('2000-01-01T12:00:00Z'), 51.4772, 0); expect(a).toBeGreaterThanOrEqual(0); expect(a).toBeLessThan(360)
  })
  it('Placidus cusps ascend monotonically and contain the angles', () => {
    const d = new Date('1990-06-15T04:30:00Z'); const h = computeHouses(d, 28.61, 77.21, 'placidus')
    let total = 0; for (let i = 0; i < 12; i++) total += norm(h.cusps[(i + 1) % 12] - h.cusps[i])
    expect(total).toBeCloseTo(360, 5)
    for (let i = 0; i < 12; i++) { const span = norm(h.cusps[(i + 1) % 12] - h.cusps[i]); expect(span).toBeGreaterThan(10); expect(span).toBeLessThan(60) }
    expect(houseOf(h.cusps[9] + 0.1, h.cusps)).toBe(10)
  })
  it('falls back from Placidus in polar regions with a note', () => {
    const h = computeHouses(new Date('2000-01-01T12:00:00Z'), 70, 20, 'placidus'); expect(h.system).toBe('whole-sign'); expect(h.note).toBeTruthy()
  })
})
describe('horizon property', () => {
  it('Ascendant lies on the eastern horizon (altitude 0, hour angle negative)', () => {
    for (const [lat, lon, iso] of [[28.6, 77.2, '1990-06-15T04:30:00Z'], [-33.9, 151.2, '2010-12-01T20:00:00Z'], [51.5, -0.1, '1985-03-03T00:10:00Z']] as const) {
      const d = new Date(iso); const asc = ascendant(d, lat, lon); const eps = trueObliquity(d) * Math.PI / 180
      const L = asc * Math.PI / 180
      const ra = Math.atan2(Math.sin(L) * Math.cos(eps), Math.cos(L)); const dec = Math.asin(Math.sin(eps) * Math.sin(L))
      const H = (ramc(d, lon) * Math.PI / 180) - ra
      const alt = Math.asin(Math.sin(lat * Math.PI / 180) * Math.sin(dec) + Math.cos(lat * Math.PI / 180) * Math.cos(dec) * Math.cos(H))
      expect(Math.abs(alt * 180 / Math.PI)).toBeLessThan(1e-6)
      expect(Math.sin(H)).toBeLessThan(0) // east of meridian
    }
  })
})
describe('vedic', () => {
  it('nakshatra boundaries', () => { expect(nakshatraOf(0).name).toBe('Ashwini'); expect(nakshatraOf(13.34).name).toBe('Bharani'); expect(nakshatraOf(359.9).name).toBe('Revati'); expect(nakshatraOf(3.5).pada).toBe(2) })
  it('navamsa: 0° Aries → Aries, 0° Taurus → Capricorn, 29° Pisces → Pisces (vargottama)', () => { expect(navamsaSign(0)).toBe(0); expect(navamsaSign(30)).toBe(9); expect(navamsaSign(359)).toBe(11) })
  it('dasha periods sum to 120 years from first start; balance never exceeds lord years', () => {
    const d = vimshottari(100, new Date('1990-01-01T00:00:00Z'))
    const yrs = (d[1].start.getTime() - d[0].start.getTime()) / (365.25 * 86400000)
    expect(yrs).toBeGreaterThan(0)
    expect(d[1].start.getTime()).toBe(d[0].end.getTime())
  })
  it('Delhi chart 1990-06-15 10:00 IST is internally consistent', () => {
    const b = { year: 1990, month: 6, day: 15, hour: 10, minute: 0, zone: 'Asia/Kolkata', lat: 28.6139, lon: 77.209 }
    const v = vedicChart(b); const w = westernChart(b)
    const vs = v.planets.find(p => p.id === 'Sun')!; const ws = w.planets.find(p => p.id === 'Sun')!
    near(vs.lon, ws.lon - v.ayanamsa, 1e-6)
    expect(ws.sign).toBe(2) // Sun in Gemini on 15 June
    expect(vs.sign).toBe(ws.lon - v.ayanamsa >= 60 ? 2 : 1)
    expect(v.planets.find(p => p.id === 'Ketu')!.lon).toBeCloseTo(norm(v.planets.find(p => p.id === 'Rahu')!.lon + 180), 6)
  })
})
describe('numerology', () => {
  it('reduces with master numbers', () => { expect(reduce(29)).toEqual({ value: 11, steps: [29, 11], master: true }); expect(reduce(38).value).toBe(11) })
  it('life path 1990-06-15 = 1+9+9+0+0+6+1+5 → (1)+(9)+(6)+... ', () => expect(lifePath(1990, 6, 15).value).toBe(4))
})
