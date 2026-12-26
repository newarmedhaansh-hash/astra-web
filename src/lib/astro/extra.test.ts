import { describe, it, expect } from 'vitest'
import { tropicalLongitude, angDiff, ayanamsaValue } from './core'
import { vedicChart, westernChart } from './charts'
import { vargaSign, ashtakavarga, BAV_TABLE } from './vedic'
import { ashtakoota, YONI_PTS } from './match'
import { solarReturnMoment, progressions, compositeChart } from './western'

const DELHI = { year: 1990, month: 6, day: 15, hour: 10, minute: 0, zone: 'Asia/Kolkata', lat: 28.6139, lon: 77.209 }
const other = { ...DELHI, year: 1993, month: 2, day: 3 }

describe('Chiron vs NASA JPL Horizons', () => {
  for (const [iso, ref] of [['1990-06-15T04:30:00Z', 106.0289], ['2026-12-26T12:00:00Z', 26.3221], ['1931-03-01T00:00:00Z', 44.6707]] as const)
    it(iso, () => expect(Math.abs(angDiff(tropicalLongitude('Chiron', new Date(iso)), ref))).toBeLessThan(0.05))
})
describe('divisions and Ashtakavarga', () => {
  it('known divisional boundaries', () => {
    expect(vargaSign(1, 'D2')).toBe(4); expect(vargaSign(31, 'D2')).toBe(3)
    expect(vargaSign(12, 'D3')).toBe(4); expect(vargaSign(8, 'D4')).toBe(3)
    expect(vargaSign(30, 'D7')).toBe(7); expect(vargaSign(3, 'D12')).toBe(1)
    expect(vargaSign(12, 'D30')).toBe(8); expect(vargaSign(30 + 22, 'D30')).toBe(9)
  })
  it('benefic-place tables total the classical 48/49/39/54/56/52/39', () => {
    expect(Object.values(BAV_TABLE).map(r => r.flat().length)).toEqual([48, 49, 39, 54, 56, 52, 39])
  })
  it('Sarvashtakavarga is always 337', () => expect(ashtakavarga(vedicChart(DELHI))!.sav.reduce((a, b) => a + b, 0)).toBe(337))
})
describe('Ashtakoota', () => {
  it('Yoni table is symmetric with 4 on the diagonal', () => YONI_PTS.forEach((r, i) => { expect(r.length).toBe(14); expect(r[i]).toBe(4); r.forEach((v, j) => expect(v).toBe(YONI_PTS[j][i])) }))
  it('identical Moons: full marks except Nadi', () => { const r = ashtakoota(5, 5); expect(r.total).toBe(28); expect(r.kootas.find(k => k.name === 'Nadi')!.score).toBe(0) })
  it('every pairing stays within bounds', () => {
    for (let a = 1; a < 360; a += 7.3) for (let b = 2; b < 360; b += 11.9) for (const k of ashtakoota(a, b).kootas) { expect(k.score).toBeGreaterThanOrEqual(0); expect(k.score).toBeLessThanOrEqual(k.max) }
  })
})
describe('Western timing', () => {
  it('solar return puts the Sun back on its natal degree', () => {
    const natal = tropicalLongitude('Sun', westernChart(DELHI).utc)
    expect(Math.abs(angDiff(tropicalLongitude('Sun', solarReturnMoment(DELHI, 2026)), natal))).toBeLessThan(0.001)
  })
  it('progressed Sun moves about a degree a year', () => {
    const p = progressions(DELHI, new Date('2020-06-15T04:30:00Z'))
    expect(angDiff(p.planets[0].lon, westernChart(DELHI).planets[0].lon)).toBeGreaterThan(28)
    expect(angDiff(p.planets[0].lon, westernChart(DELHI).planets[0].lon)).toBeLessThan(30)
  })
  it('composite of a chart with itself is that chart', () => { const w = westernChart(DELHI); expect(compositeChart(w, w).planets[1].lon).toBeCloseTo(w.planets[1].lon, 6) })
  it('composite lies between the two charts', () => { const a = westernChart(DELHI), b = westernChart(other), c = compositeChart(a, b); expect(Math.abs(angDiff(c.planets[0].lon, a.planets[0].lon))).toBeCloseTo(Math.abs(angDiff(c.planets[0].lon, b.planets[0].lon)), 6) })
})
describe('ayanamsa options', () => it('J2000 ordering Raman < KP < Lahiri < Fagan', () => {
  const d = new Date('2000-01-01T12:00:00Z'); const v = (['raman', 'kp', 'lahiri', 'fagan'] as const).map(k => ayanamsaValue(d, k))
  expect([...v].sort((a, b) => a - b)).toEqual(v)
}))
