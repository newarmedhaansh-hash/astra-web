// Cosmic calendar events computed from the ephemeris (no hard-coded dates).
import * as A from 'astronomy-engine'
import { tropicalLongitude, toSidereal, signIndex, angDiff, SIGNS, VEDIC_SIGNS, BodyId, dailySpeed, fmtDeg, Ayanamsa } from './astro/core'
import { nakshatraOf } from './astro/charts'
import type { WesternChart, VedicChart } from './astro/charts'
import { HOUSE_THEME, PLANET_ACTION, ordinal } from './interp'

export type EventType = 'moon' | 'eclipse' | 'retrograde' | 'ingress' | 'conjunction' | 'vedic'
export interface CosmicEvent { id: string; type: EventType; body: BodyId; title: string; date: Date; detail: string }
const CONJ: BodyId[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']
const DAY = 86400000
const SLOW: BodyId[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto']
const ING: BodyId[] = ['Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']

function bisect(f: (t: Date) => boolean, lo: Date, hi: Date): Date { // first time f is true in (lo,hi]
  let a = lo.getTime(), b = hi.getTime()
  while (b - a > 60000) { const m = (a + b) / 2; if (f(new Date(m))) b = m; else a = m }
  return new Date(b)
}
export function eventsBetween(start: Date, end: Date, ayanamsa: Ayanamsa = 'lahiri'): CosmicEvent[] {
  const out: CosmicEvent[] = []
  const days = Math.ceil((end.getTime() - start.getTime()) / DAY)
  // Moon phases
  const phases = ['New Moon', 'First Quarter', 'Full Moon', 'Last Quarter']
  let mq = A.SearchMoonQuarter(start)
  while (mq.time.date < end) {
    const t = mq.time.date; const sign = SIGNS[signIndex(tropicalLongitude('Moon', t))]
    out.push({ id: `moon-${t.getTime()}`, type: 'moon', body: 'Moon', title: phases[mq.quarter] + (mq.quarter === 0 ? ' (Amavasya)' : mq.quarter === 2 ? ' (Purnima)' : ''), date: t, detail: `Moon in ${sign} (tropical).` })
    mq = A.NextMoonQuarter(mq)
  }
  // Eclipses
  let le = A.SearchLunarEclipse(start)
  while (le.peak.date < end) { out.push({ id: `le-${le.peak.date.getTime()}`, type: 'eclipse', body: 'Moon', title: `${le.kind} lunar eclipse`, date: le.peak.date, detail: 'Peak time. Visibility depends on location.' }); le = A.NextLunarEclipse(le.peak) }
  let se = A.SearchGlobalSolarEclipse(start)
  while (se.peak.date < end) { out.push({ id: `se-${se.peak.date.getTime()}`, type: 'eclipse', body: 'Sun', title: `${se.kind} solar eclipse`, date: se.peak.date, detail: 'Global peak time. Visibility depends on location.' }); se = A.NextGlobalSolarEclipse(se.peak) }
  // Stations & ingresses by daily scan + bisection
  for (let i = 0; i < days; i++) {
    const t0 = new Date(start.getTime() + i * DAY), t1 = new Date(t0.getTime() + DAY)
    for (const p of SLOW) {
      const s0 = dailySpeed(p, t0) < 0, s1 = dailySpeed(p, t1) < 0
      if (s0 !== s1) {
        const t = bisect(x => (dailySpeed(p, x) < 0) === s1, t0, t1)
        out.push({ id: `st-${p}-${t.getTime()}`, type: 'retrograde', body: p, title: `${p} stations ${s1 ? 'retrograde' : 'direct'}`, date: t, detail: `At ${tropicalLongitude(p, t).toFixed(1)}° ecliptic longitude (${SIGNS[signIndex(tropicalLongitude(p, t))]}).` })
      }
    }
    for (const p of ING) {
      const a = signIndex(tropicalLongitude(p, t0)), b = signIndex(tropicalLongitude(p, t1))
      if (a !== b) { const t = bisect(x => signIndex(tropicalLongitude(p, x)) === b, t0, t1); out.push({ id: `ing-${p}-${t.getTime()}`, type: 'ingress', body: p, title: `${p} enters ${SIGNS[b]}`, date: t, detail: 'Tropical (Western) zodiac ingress.' }) }
    }
  }
  // Conjunctions: the longitude difference changes sign while the pair is close
  for (let i = 0; i < days; i++) {
    const t0 = new Date(start.getTime() + i * DAY), t1 = new Date(t0.getTime() + DAY)
    const l0 = CONJ.map(p => tropicalLongitude(p, t0)), l1 = CONJ.map(p => tropicalLongitude(p, t1))
    for (let a = 0; a < CONJ.length; a++) for (let b = a + 1; b < CONJ.length; b++) {
      const d0 = angDiff(l0[a], l0[b]), d1 = angDiff(l1[a], l1[b])
      if (Math.abs(d0) < 10 && Math.sign(d0) !== Math.sign(d1)) {
        const t = bisect(x => Math.sign(angDiff(tropicalLongitude(CONJ[a], x), tropicalLongitude(CONJ[b], x))) === Math.sign(d1), t0, t1)
        const l = tropicalLongitude(CONJ[a], t)
        out.push({ id: `cj-${CONJ[a]}-${CONJ[b]}-${t.getTime()}`, type: 'conjunction', body: CONJ[b], title: `${CONJ[a]}–${CONJ[b]} conjunction`, date: t, detail: `Both at ${fmtDeg(l)} ${SIGNS[signIndex(l)]} (tropical).` })
      }
    }
  }
  // Vedic: Sankranti (sidereal Sun ingress) and Ekadashi (11th lunar day of each fortnight)
  for (let i = 0; i < days; i++) {
    const t0 = new Date(start.getTime() + i * DAY), t1 = new Date(t0.getTime() + DAY)
    const sid = (x: Date) => signIndex(toSidereal(tropicalLongitude('Sun', x), x, ayanamsa))
    const b = sid(t1)
    if (sid(t0) !== b) { const t = bisect(x => sid(x) === b, t0, t1); out.push({ id: `sk-${t.getTime()}`, type: 'vedic', body: 'Sun', title: `${VEDIC_SIGNS[b]} Sankranti`, date: t, detail: `Sun enters sidereal ${VEDIC_SIGNS[b]}.` }) }
  }
  for (const [angle, paksha] of [[120, 'Shukla'], [300, 'Krishna']] as const) {
    let from = start
    for (;;) {
      const m = A.SearchMoonPhase(angle, from, 40)
      if (!m || m.date >= end) break
      out.push({ id: `ek-${m.date.getTime()}`, type: 'vedic', body: 'Moon', title: `${paksha} Ekadashi begins`, date: m.date, detail: 'Start of the 11th tithi. Observance dates follow local sunrise, so check a local panchang.' })
      from = new Date(m.date.getTime() + 20 * DAY)
    }
  }
  return out.sort((x, y) => x.date.getTime() - y.date.getTime())
}
export function moonPhaseName(date: Date) {
  const a = A.MoonPhase(date)
  const n = a < 22.5 || a >= 337.5 ? 'New Moon' : a < 67.5 ? 'Waxing Crescent' : a < 112.5 ? 'First Quarter' : a < 157.5 ? 'Waxing Gibbous' : a < 202.5 ? 'Full Moon' : a < 247.5 ? 'Waning Gibbous' : a < 292.5 ? 'Last Quarter' : 'Waning Crescent'
  return { name: n, angle: a, illumination: A.Illumination(A.Body.Moon, date).phase_fraction }
}

const GENERAL: Record<EventType, string> = {
  moon: 'Lunar phases are traditionally used to mark beginnings (new), action (first quarter), culmination (full) and release (last quarter).',
  eclipse: 'Traditions treat eclipses as turning points. Many Vedic households avoid starting new ventures around them.',
  retrograde: 'A station is when a planet appears to stop and change direction; associated with review and revisiting.',
  ingress: 'A change of sign shifts the style in which that planet is read.',
  conjunction: 'Two planets sharing a degree are read as blending their themes.',
  vedic: 'Observed in the Vedic calendar; customs vary by region.',
}
export function eventDetails(e: CosmicEvent, natal?: { western: WesternChart; vedic: VedicChart }) {
  const lon = tropicalLongitude(e.body, e.date), v = natal?.vedic
  const sid = toSidereal(lon, e.date, v?.ayanamsaKind ?? 'lahiri')
  const relevance: string[] = []
  if (natal) {
    const w = natal.western, ref = w.asc ?? w.planets[0].lon
    const hw = ((signIndex(lon) - signIndex(ref) + 12) % 12) + 1
    relevance.push(`Western: falls in your ${ordinal(hw)} house from the ${w.asc !== undefined ? 'Ascendant' : 'Sun'} sign (${HOUSE_THEME[hw - 1]}).`)
    const hv = ((signIndex(sid) - v!.moonSign + 12) % 12) + 1
    relevance.push(`Vedic: ${ordinal(hv)} from your natal Moon (${HOUSE_THEME[hv - 1]}).`)
    for (const p of w.planets) if (p.id !== 'SouthNode' && Math.abs(angDiff(p.lon, lon)) <= 3) relevance.push(`Within ${Math.abs(angDiff(p.lon, lon)).toFixed(1)}° of your natal ${p.id}.`)
  }
  return {
    positions: `${e.body}: ${fmtDeg(lon)} ${SIGNS[signIndex(lon)]} (tropical) · ${fmtDeg(sid)} ${VEDIC_SIGNS[signIndex(sid)]}, ${nakshatraOf(sid).name} (sidereal)`,
    western: `${e.body} in ${SIGNS[signIndex(lon)]}: ${e.body} ${PLANET_ACTION[e.body] ?? ''}.`,
    vedic: `${e.body} in ${VEDIC_SIGNS[signIndex(sid)]}, nakshatra ${nakshatraOf(sid).name} (lord ${nakshatraOf(sid).lord}).`,
    general: GENERAL[e.type], relevance,
  }
}
/** Calendar file with an alarm, so any phone or computer calendar can do the reminding for free. */
export function icsFor(e: { id: string; title: string; date: Date; detail: string }) {
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const esc = (t: string) => t.replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n')
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ASTRA//EN', 'BEGIN:VEVENT', `UID:${e.id}@astra`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(e.date)}`, `DTEND:${f(new Date(e.date.getTime() + 1800000))}`, `SUMMARY:${esc(e.title)}`, `DESCRIPTION:${esc(e.detail)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, 'TRIGGER:-PT2H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
}
