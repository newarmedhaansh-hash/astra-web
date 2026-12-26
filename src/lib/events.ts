// Cosmic calendar events computed from the ephemeris (no hard-coded dates).
import * as A from 'astronomy-engine'
import { tropicalLongitude, signIndex, SIGNS, BodyId, dailySpeed } from './astro/core'

export interface CosmicEvent { id: string; type: 'moon' | 'eclipse' | 'retrograde' | 'ingress'; title: string; date: Date; detail: string }
const DAY = 86400000
const SLOW: BodyId[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto']
const ING: BodyId[] = ['Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']

function bisect(f: (t: Date) => boolean, lo: Date, hi: Date): Date { // first time f is true in (lo,hi]
  let a = lo.getTime(), b = hi.getTime()
  while (b - a > 60000) { const m = (a + b) / 2; if (f(new Date(m))) b = m; else a = m }
  return new Date(b)
}
export function eventsBetween(start: Date, end: Date): CosmicEvent[] {
  const out: CosmicEvent[] = []
  const days = Math.ceil((end.getTime() - start.getTime()) / DAY)
  // Moon phases
  const phases = ['New Moon', 'First Quarter', 'Full Moon', 'Last Quarter']
  let mq = A.SearchMoonQuarter(start)
  while (mq.time.date < end) {
    const t = mq.time.date; const sign = SIGNS[signIndex(tropicalLongitude('Moon', t))]
    out.push({ id: `moon-${t.getTime()}`, type: 'moon', title: phases[mq.quarter], date: t, detail: `Moon in ${sign} (tropical).` })
    mq = A.NextMoonQuarter(mq)
  }
  // Eclipses
  let le = A.SearchLunarEclipse(start)
  while (le.peak.date < end) { out.push({ id: `le-${le.peak.date.getTime()}`, type: 'eclipse', title: `${le.kind} lunar eclipse`, date: le.peak.date, detail: 'Peak time. Visibility depends on location.' }); le = A.NextLunarEclipse(le.peak) }
  let se = A.SearchGlobalSolarEclipse(start)
  while (se.peak.date < end) { out.push({ id: `se-${se.peak.date.getTime()}`, type: 'eclipse', title: `${se.kind} solar eclipse`, date: se.peak.date, detail: 'Global peak time. Visibility depends on location.' }); se = A.NextGlobalSolarEclipse(se.peak) }
  // Stations & ingresses by daily scan + bisection
  for (let i = 0; i < days; i++) {
    const t0 = new Date(start.getTime() + i * DAY), t1 = new Date(t0.getTime() + DAY)
    for (const p of SLOW) {
      const s0 = dailySpeed(p, t0) < 0, s1 = dailySpeed(p, t1) < 0
      if (s0 !== s1) {
        const t = bisect(x => (dailySpeed(p, x) < 0) === s1, t0, t1)
        out.push({ id: `st-${p}-${t.getTime()}`, type: 'retrograde', title: `${p} stations ${s1 ? 'retrograde' : 'direct'}`, date: t, detail: `At ${tropicalLongitude(p, t).toFixed(1)}° ecliptic longitude (${SIGNS[signIndex(tropicalLongitude(p, t))]}).` })
      }
    }
    for (const p of ING) {
      const a = signIndex(tropicalLongitude(p, t0)), b = signIndex(tropicalLongitude(p, t1))
      if (a !== b) { const t = bisect(x => signIndex(tropicalLongitude(p, x)) === b, t0, t1); out.push({ id: `ing-${p}-${t.getTime()}`, type: 'ingress', title: `${p} enters ${SIGNS[b]}`, date: t, detail: 'Tropical zodiac. For the Vedic (sidereal) sign, the ingress occurs ~24 days later for the Sun.' }) }
    }
  }
  return out.sort((x, y) => x.date.getTime() - y.date.getTime())
}
export function moonPhaseName(date: Date) {
  const a = A.MoonPhase(date)
  const n = a < 22.5 || a >= 337.5 ? 'New Moon' : a < 67.5 ? 'Waxing Crescent' : a < 112.5 ? 'First Quarter' : a < 157.5 ? 'Waxing Gibbous' : a < 202.5 ? 'Full Moon' : a < 247.5 ? 'Waning Gibbous' : a < 292.5 ? 'Last Quarter' : 'Waning Crescent'
  return { name: n, angle: a, illumination: A.Illumination(A.Body.Moon, date).phase_fraction }
}
