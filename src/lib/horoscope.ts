// Readings composed from real transits. "General" uses only a chosen sign; "personal" uses the birth chart.
import { tropicalLongitude, toSidereal, signIndex, angDiff, BodyId, Ayanamsa } from './astro/core'
import type { WesternChart, VedicChart } from './astro/charts'
import { HOUSE_THEME, PLANET_ACTION, ASPECT_FEEL, PLANET_THEME, ordinal } from './interp'

export type Period = 'day' | 'week' | 'month' | 'year'
export const CATEGORIES = [
  { id: 'general', label: 'Overview', houses: [1], points: ['Sun', 'Moon', 'Asc'] },
  { id: 'love', label: 'Love & relationships', houses: [5, 7], points: ['Venus', 'Moon'] },
  { id: 'career', label: 'Career', houses: [10, 6], points: ['MC', 'Sun', 'Saturn'] },
  { id: 'money', label: 'Money', houses: [2, 8, 11], points: ['Venus', 'Jupiter'] },
  { id: 'education', label: 'Education', houses: [3, 9], points: ['Mercury', 'Jupiter'] },
  { id: 'growth', label: 'Personal development', houses: [12, 1], points: ['Saturn', 'North Node'] },
  { id: 'social', label: 'Social life', houses: [11, 3], points: ['Mercury', 'Venus'] },
]
const DAY = 86400000
export function sampleDates(period: Period, start: Date): Date[] {
  const [n, step] = { day: [1, 1], week: [7, 1], month: [11, 3], year: [25, 15] }[period]
  return Array.from({ length: n }, (_, i) => new Date(start.getTime() + i * step * DAY))
}
const MOVERS: Record<Period, BodyId[]> = {
  day: ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'], week: ['Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'],
  month: ['Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'], year: ['Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'],
}
const VEDIC_MOVERS: Record<Period, BodyId[]> = { ...MOVERS, year: ['Jupiter', 'Saturn', 'Rahu', 'Ketu'] }
/** Classical gochar: houses from the natal Moon considered supportive for each graha. */
const GOOD: Record<string, number[]> = { Sun: [3, 6, 10, 11], Moon: [1, 3, 6, 7, 10, 11], Mars: [3, 6, 11], Mercury: [2, 4, 6, 8, 10, 11], Jupiter: [2, 5, 7, 9, 11], Venus: [1, 2, 3, 4, 5, 8, 9, 11, 12], Saturn: [3, 6, 11], Rahu: [3, 6, 11], Ketu: [3, 6, 11] }

export interface Reading { id: string; label: string; lines: string[] }
export interface HoroscopeInput {
  period: Period; start: Date; tradition: 'western' | 'vedic'; ayanamsa: Ayanamsa
  sign: number // reference sign (0 = Aries): chosen sign, natal Sun/Ascendant sign (western) or natal Moon sign (vedic)
  natal?: WesternChart // present => add personal transit aspects (western)
}
export function horoscope({ period, start, tradition, ayanamsa, sign, natal }: HoroscopeInput): Reading[] {
  const dates = sampleDates(period, start)
  const movers = (tradition === 'vedic' ? VEDIC_MOVERS : MOVERS)[period]
  const lon = (p: BodyId, d: Date) => tradition === 'vedic' ? toSidereal(tropicalLongitude(p, d), d, ayanamsa) : tropicalLongitude(p, d)
  const tracks = movers.map(p => ({ p, lons: dates.map(d => lon(p, d)) }))
  const houses = tracks.map(t => ({ p: t.p, list: Array.from(new Set(t.lons.map(l => ((signIndex(l) - sign + 12) % 12) + 1))) }))

  const aspects: { t: BodyId; n: string; name: string; orb: number }[] = []
  if (natal && tradition === 'western') {
    const pts = [...natal.planets.map(p => ({ id: p.id === 'Rahu' ? 'North Node' : (p.id as string), lon: p.lon })), ...(natal.asc !== undefined ? [{ id: 'Asc', lon: natal.asc }, { id: 'MC', lon: natal.mc! }] : [])]
    const orb = period === 'day' ? 2.5 : 1.5
    for (const t of tracks) {
      if (t.p === 'Moon' && period !== 'day') continue
      for (const n of pts) for (const [name, angle] of [['Conjunction', 0], ['Sextile', 60], ['Square', 90], ['Trine', 120], ['Opposition', 180]] as const) {
        const best = Math.min(...t.lons.map(l => Math.abs(Math.abs(angDiff(l, n.lon)) - angle)))
        if (best <= orb) aspects.push({ t: t.p, n: n.id, name, orb: best })
      }
    }
    aspects.sort((a, b) => a.orb - b.orb)
  }
  const when = { day: 'today', week: 'this week', month: 'this month', year: 'this year' }[period]
  return CATEGORIES.map(c => {
    const lines: string[] = []
    for (const a of aspects.filter(a => c.points.includes(a.n)).slice(0, 2))
      lines.push(`Transiting ${a.t} ${a.name.toLowerCase()} your natal ${a.n} (${a.orb.toFixed(1)}° at closest): it ${ASPECT_FEEL[a.name]} between ${PLANET_THEME[a.t]} and ${PLANET_THEME[a.n] ?? a.n}.`)
    for (const h of houses) for (const n of h.list.filter(x => c.houses.includes(x)).slice(0, 2)) {
      const tone = tradition === 'vedic' ? (GOOD[h.p]?.includes(n) ? ' Gochar rules count this as a supportive placement.' : ' Gochar rules suggest pacing yourself.') : ''
      lines.push(`${h.p} ${h.list.length > 1 ? 'passes through' : 'is in'} your ${ordinal(n)} house (${HOUSE_THEME[n - 1]}) ${when} and ${PLANET_ACTION[h.p]}.${tone}`)
    }
    return { id: c.id, label: c.label, lines: lines.slice(0, 4) }
  })
}
export const vedicRef = (v: VedicChart) => v.moonSign
