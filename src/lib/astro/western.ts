// Solar return, secondary progressions and composite charts.
import * as A from 'astronomy-engine'
import { tropicalLongitude, norm, angDiff, signIndex, degInSign, BodyId, computeHouses, houseOf } from './core'
import { BirthInput, resolveBirth, WesternChart, WPlanet, findAspects, westernChart } from './charts'

/** Moment in `year` when the Sun returns to its natal longitude. */
export function solarReturnMoment(b: BirthInput, year: number): Date {
  const natal = tropicalLongitude('Sun', resolveBirth(b).utc)
  const from = new Date(Date.UTC(year, b.month - 1, b.day) - 6 * 86400000)
  return A.SearchSunLongitude(natal, from, 14)!.date
}
export function solarReturnChart(b: BirthInput, year: number, place: { lat: number; lon: number }): { chart: WesternChart; moment: Date } {
  const moment = solarReturnMoment(b, year)
  const chart = westernChart({ year: moment.getUTCFullYear(), month: moment.getUTCMonth() + 1, day: moment.getUTCDate(), hour: moment.getUTCHours(), minute: moment.getUTCMinutes(), zone: 'UTC', lat: place.lat, lon: place.lon })
  return { chart, moment }
}

/** Secondary progressions: one day after birth stands for one year of life. */
export function progressions(b: BirthInput, at: Date) {
  const natal = westernChart(b)
  const years = (at.getTime() - natal.utc.getTime()) / (365.2422 * 86400000)
  const progressedDate = new Date(natal.utc.getTime() + years * 86400000)
  const ids: BodyId[] = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']
  const planets = ids.map(id => { const lon = tropicalLongitude(id, progressedDate); return { id, lon, sign: signIndex(lon), degree: degInSign(lon) } })
  const natalPts = [...natal.planets.filter(p => p.id !== 'SouthNode').map(p => ({ id: p.id as string, lon: p.lon })), ...(natal.asc !== undefined ? [{ id: 'Asc', lon: natal.asc }, { id: 'MC', lon: natal.mc! }] : [])]
  const hits: { p: BodyId; natal: string; name: string; orb: number }[] = []
  for (const p of planets) for (const n of natalPts) {
    const a = findAspects([{ id: 'p', lon: p.lon }, { id: 'n', lon: n.lon }])[0]
    if (a && a.orb <= 1 && a.name !== 'Quincunx') hits.push({ p: p.id, natal: n.id, name: a.name, orb: a.orb })
  }
  return { years, progressedDate, planets, hits: hits.sort((x, y) => x.orb - y.orb) }
}

const midpoint = (a: number, b: number) => norm(a + angDiff(b, a) / 2)
/** Midpoint composite. Houses are Whole Sign from the composite Ascendant (needs both birth times). */
export function compositeChart(a: WesternChart, b: WesternChart): WesternChart {
  const asc = a.asc !== undefined && b.asc !== undefined ? midpoint(a.asc, b.asc) : undefined
  const mc = a.mc !== undefined && b.mc !== undefined ? midpoint(a.mc, b.mc) : undefined
  const cusps = asc !== undefined ? Array.from({ length: 12 }, (_, i) => norm(Math.floor(asc / 30) * 30 + i * 30)) : undefined
  const planets: WPlanet[] = a.planets.map(p => {
    const lon = midpoint(p.lon, b.planets.find(q => q.id === p.id)!.lon)
    return { id: p.id, lon, sign: signIndex(lon), degree: degInSign(lon), retrograde: false, house: cusps ? houseOf(lon, cusps) : undefined }
  })
  return { kind: 'western', zodiac: 'tropical', utc: a.utc, timeKnown: asc !== undefined, planets, asc, mc,
    houses: cusps ? { system: 'whole-sign', requested: 'whole-sign', cusps } : undefined,
    aspects: findAspects(planets.filter(p => p.id !== 'SouthNode').map(p => ({ id: p.id, lon: p.lon }))), warnings: [] }
}
export { computeHouses }
