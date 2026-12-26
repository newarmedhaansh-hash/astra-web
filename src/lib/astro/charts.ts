import {
  BodyId, WESTERN_BODIES, tropicalLongitude, isRetrograde, dailySpeed, computeHouses, houseOf,
  signIndex, degInSign, norm, angDiff, toSidereal, ayanamsaValue, HouseSystem, localToUtc, ascendant, midheaven, Ayanamsa,
} from './core'

export interface BirthInput {
  name?: string
  year: number; month: number; day: number
  hour?: number; minute?: number   // undefined => birth time unknown
  zone: string                     // IANA zone resolved from birth place
  lat: number; lon: number         // lon east-positive
  place?: string
}

export interface Resolved { utc: Date; offsetMinutes: number; timeKnown: boolean; warnings: string[] }
export function resolveBirth(b: BirthInput): Resolved {
  const warnings: string[] = []
  const timeKnown = b.hour !== undefined && b.minute !== undefined
  const r = localToUtc(b.year, b.month, b.day, timeKnown ? b.hour! : 12, timeKnown ? b.minute! : 0, b.zone)
  if (r.nonexistent) warnings.push('This local time did not exist (daylight-saving gap). The offset before the change was used.')
  if (r.ambiguous) warnings.push('This local time occurred twice (daylight-saving overlap). The earlier occurrence (daylight time) was used — check your birth record.')
  if (!timeKnown) warnings.push('Birth time unknown: noon was used. Ascendant and houses are omitted, and the Moon (which moves ~13° per day) may be off by up to ~6.5°.')
  return { utc: r.utc, offsetMinutes: r.offsetMinutes, timeKnown, warnings }
}

// ============================== WESTERN ==================================
export type AspectName = 'Conjunction'|'Opposition'|'Trine'|'Square'|'Sextile'|'Quincunx'
const ASPECTS: { name: AspectName; angle: number; orb: number }[] = [
  { name: 'Conjunction', angle: 0, orb: 8 }, { name: 'Opposition', angle: 180, orb: 8 }, { name: 'Trine', angle: 120, orb: 8 },
  { name: 'Square', angle: 90, orb: 7 }, { name: 'Sextile', angle: 60, orb: 5 }, { name: 'Quincunx', angle: 150, orb: 3 },
]
export const ASPECT_ORB_NOTE = 'Orbs: conjunction/opposition/trine 8°, square 7°, sextile 5°, quincunx 3°. Applying/separating is not distinguished.'

export interface Aspect { a: string; b: string; name: AspectName; orb: number }
export function findAspects(points: { id: string; lon: number }[], skip?: (a: string, b: string) => boolean): Aspect[] {
  const out: Aspect[] = []
  for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) {
    if (skip?.(points[i].id, points[j].id)) continue
    const sep = Math.abs(angDiff(points[i].lon, points[j].lon))
    for (const asp of ASPECTS) {
      const orb = Math.abs(sep - asp.angle)
      if (orb <= asp.orb) { out.push({ a: points[i].id, b: points[j].id, name: asp.name, orb: +orb.toFixed(2) }); break }
    }
  }
  return out.sort((x, y) => x.orb - y.orb)
}

export interface WPlanet { id: BodyId; lon: number; sign: number; degree: number; retrograde: boolean; house?: number }
export interface WesternChart {
  kind: 'western'; zodiac: 'tropical'; utc: Date; timeKnown: boolean
  planets: WPlanet[]; asc?: number; mc?: number; houses?: { system: HouseSystem; requested: HouseSystem; cusps: number[]; note?: string }
  aspects: Aspect[]; warnings: string[]
}
export function westernChart(b: BirthInput, system: HouseSystem = 'placidus'): WesternChart {
  const r = resolveBirth(b)
  const ids: BodyId[] = [...WESTERN_BODIES, 'Chiron', 'Rahu', 'SouthNode']
  const houses = r.timeKnown ? computeHouses(r.utc, b.lat, b.lon, system) : undefined
  const planets: WPlanet[] = ids.map(id => {
    const lon = tropicalLongitude(id, r.utc)
    return { id, lon, sign: signIndex(lon), degree: degInSign(lon), retrograde: isRetrograde(id, r.utc), house: houses ? houseOf(lon, houses.cusps) : undefined }
  })
  const asc = r.timeKnown ? ascendant(r.utc, b.lat, b.lon) : undefined
  const mc = r.timeKnown ? midheaven(r.utc, b.lon) : undefined
  const pts: { id: string; lon: number }[] = planets.filter(p => p.id !== 'SouthNode').map(p => ({ id: p.id as string, lon: p.lon }))
  if (asc !== undefined) pts.push({ id: 'Asc', lon: asc }, { id: 'MC', lon: mc! })
  return { kind: 'western', zodiac: 'tropical', utc: r.utc, timeKnown: r.timeKnown, planets, asc, mc, houses, aspects: findAspects(pts), warnings: [...r.warnings, ...(houses?.note ? [houses.note] : [])] }
}

// =============================== VEDIC ===================================
export const GRAHAS: BodyId[] = ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn','Rahu','Ketu']
export const NAKSHATRAS = ['Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishta','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati']
export const DASHA_ORDER: BodyId[] = ['Ketu','Venus','Sun','Moon','Mars','Rahu','Jupiter','Saturn','Mercury']
export const DASHA_YEARS: Record<string, number> = { Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17 }
export const SIGN_LORD: BodyId[] = ['Mars','Venus','Mercury','Moon','Sun','Mercury','Venus','Mars','Jupiter','Saturn','Saturn','Jupiter']
const EXALT: Partial<Record<BodyId, number>> = { Sun: 0, Moon: 1, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 11, Saturn: 6 }
const OWN: Partial<Record<BodyId, number[]>> = { Sun: [4], Moon: [3], Mars: [0, 7], Mercury: [2, 5], Jupiter: [8, 11], Venus: [1, 6], Saturn: [9, 10] }
export type Dignity = 'Exalted'|'Own sign'|'Debilitated'|'Neutral'|'—'
export function dignity(id: BodyId, sign: number): Dignity {
  if (id === 'Rahu' || id === 'Ketu') return '—'
  if (EXALT[id] === sign) return 'Exalted'
  if ((EXALT[id]! + 6) % 12 === sign) return 'Debilitated'
  if (OWN[id]?.includes(sign)) return 'Own sign'
  return 'Neutral'
}
const NAK_SPAN = 360 / 27
export function nakshatraOf(lon: number) {
  const i = Math.floor(norm(lon) / NAK_SPAN)
  const into = norm(lon) - i * NAK_SPAN
  return { index: i, name: NAKSHATRAS[i], pada: Math.floor(into / (NAK_SPAN / 4)) + 1, lord: DASHA_ORDER[i % 9], fraction: into / NAK_SPAN }
}

export function navamsaSign(lon: number): number {
  const s = signIndex(lon); const n = Math.floor(degInSign(lon) / (30 / 9))
  const start = [0, 9, 6, 3][s % 4] // fire→Aries, earth→Capricorn, air→Libra, water→Cancer
  return (start + n) % 12
}
export function dashamsaSign(lon: number): number {
  const s = signIndex(lon); const n = Math.floor(degInSign(lon) / 3)
  return (s + (s % 2 === 0 ? 0 : 8) + n) % 12 // odd signs (Aries=index 0) count from themselves, even from the 9th
}

export interface VPlanet { id: BodyId; lon: number; sign: number; degree: number; house?: number; nakshatra: ReturnType<typeof nakshatraOf>; retrograde: boolean; dignity: Dignity; d9: number; d10: number }
export interface DashaPeriod { lord: BodyId; start: Date; end: Date }
export interface VedicChart {
  kind: 'vedic'; zodiac: 'sidereal'; ayanamsa: number; ayanamsaKind: Ayanamsa; utc: Date; timeKnown: boolean
  planets: VPlanet[]; lagna?: number; lagnaSign?: number; lagnaNakshatra?: ReturnType<typeof nakshatraOf>
  moonSign: number; dasha: DashaPeriod[]; warnings: string[]
}
const YEAR_MS = 365.25 * 86400000

export function vedicChart(b: BirthInput, kind: Ayanamsa = 'lahiri'): VedicChart {
  const r = resolveBirth(b)
  const ay = ayanamsaValue(r.utc, kind)
  const planets: VPlanet[] = GRAHAS.map(id => {
    const lon = toSidereal(tropicalLongitude(id, r.utc), r.utc, kind)
    const sign = signIndex(lon)
    return { id, lon, sign, degree: degInSign(lon), nakshatra: nakshatraOf(lon), retrograde: isRetrograde(id, r.utc), dignity: dignity(id, sign), d9: navamsaSign(lon), d10: dashamsaSign(lon) }
  })
  let lagna: number | undefined
  if (r.timeKnown) {
    lagna = toSidereal(ascendant(r.utc, b.lat, b.lon), r.utc, kind)
    for (const p of planets) p.house = ((p.sign - signIndex(lagna) + 12) % 12) + 1 // Whole Sign
  }
  const moon = planets.find(p => p.id === 'Moon')!
  return {
    kind: 'vedic', zodiac: 'sidereal', ayanamsa: ay, ayanamsaKind: kind, utc: r.utc, timeKnown: r.timeKnown, planets,
    lagna, lagnaSign: lagna !== undefined ? signIndex(lagna) : undefined, lagnaNakshatra: lagna !== undefined ? nakshatraOf(lagna) : undefined,
    moonSign: moon.sign, dasha: vimshottari(moon.lon, r.utc),
    warnings: [...r.warnings, ...(r.timeKnown ? [] : ['Lagna, houses, divisional charts and yogas that depend on them need a birth time. Dasha timing depends on the Moon and may be inaccurate.'])],
  }
}

/** Vimshottari mahadashas from birth, 120 years, starting with the balance of the birth nakshatra lord. */
export function vimshottari(moonSidereal: number, birth: Date): DashaPeriod[] {
  const nk = nakshatraOf(moonSidereal)
  const startIdx = DASHA_ORDER.indexOf(nk.lord)
  const out: DashaPeriod[] = []
  let cursor = birth.getTime() - nk.fraction * DASHA_YEARS[nk.lord] * YEAR_MS
  for (let i = 0; i < 10; i++) {
    const lord = DASHA_ORDER[(startIdx + i) % 9]
    const end = cursor + DASHA_YEARS[lord] * YEAR_MS
    out.push({ lord, start: new Date(cursor), end: new Date(end) })
    cursor = end
  }
  return out
}
/** Sub-periods (antar / pratyantar) of any period. Durations are proportional to Vimshottari years. */
export function subPeriods(p: DashaPeriod): DashaPeriod[] {
  const total = p.end.getTime() - p.start.getTime()
  const startIdx = DASHA_ORDER.indexOf(p.lord)
  let cursor = p.start.getTime()
  return Array.from({ length: 9 }, (_, i) => {
    const lord = DASHA_ORDER[(startIdx + i) % 9]
    const end = cursor + (total * DASHA_YEARS[lord]) / 120
    const sp = { lord, start: new Date(cursor), end: new Date(end) }
    cursor = end
    return sp
  })
}
export function currentDasha(dasha: DashaPeriod[], at: Date) {
  const md = dasha.find(d => at >= d.start && at < d.end)
  if (!md) return undefined
  const ad = subPeriods(md).find(d => at >= d.start && at < d.end)
  const pd = ad ? subPeriods(ad).find(d => at >= d.start && at < d.end) : undefined
  return { md, ad, pd }
}

// ---- Vedic analysis ---------------------------------------------------------
const DRISHTI: Record<string, number[]> = { Mars: [4, 7, 8], Jupiter: [5, 7, 9], Saturn: [3, 7, 10] }
/** Graha drishti: planet at sign s aspects the sign (s + n - 1). Returns aspected house numbers relative to the planet. */
export function grahaAspects(planets: VPlanet[]) {
  const out: { from: BodyId; to: BodyId; kind: string }[] = []
  for (const p of planets) {
    if (p.id === 'Rahu' || p.id === 'Ketu') continue
    for (const n of DRISHTI[p.id] ?? [7]) {
      const target = (p.sign + n - 1) % 12
      for (const q of planets) if (q.id !== p.id && q.sign === target) out.push({ from: p.id, to: q.id, kind: `${n}th aspect` })
    }
  }
  return out
}
export function conjunctions(planets: VPlanet[]) {
  const out: { sign: number; ids: BodyId[] }[] = []
  for (let s = 0; s < 12; s++) { const ids = planets.filter(p => p.sign === s).map(p => p.id); if (ids.length > 1) out.push({ sign: s, ids }) }
  return out
}

export interface Finding { name: string; present: boolean; rule: string; detail: string }
export function vedicYogas(c: VedicChart): Finding[] {
  const g = (id: BodyId) => c.planets.find(p => p.id === id)!
  const fromMoon = (id: BodyId) => ((g(id).sign - g('Moon').sign + 12) % 12) + 1
  const out: Finding[] = []
  const gk = [1, 4, 7, 10].includes(fromMoon('Jupiter'))
  out.push({ name: 'Gaja Kesari Yoga', present: gk, rule: 'Jupiter in a kendra (1st, 4th, 7th or 10th house) from the Moon.', detail: `Jupiter is in the ${fromMoon('Jupiter')}th house counted from the Moon.` })
  const ba = g('Sun').sign === g('Mercury').sign
  out.push({ name: 'Budha-Aditya Yoga', present: ba, rule: 'Sun and Mercury in the same sign.', detail: ba ? 'Both are in ' + VEDIC_NAME(g('Sun').sign) + '.' : 'Sun and Mercury are in different signs.' })
  const cm = g('Moon').sign === g('Mars').sign
  out.push({ name: 'Chandra-Mangala Yoga', present: cm, rule: 'Moon and Mars in the same sign.', detail: cm ? 'Both are in ' + VEDIC_NAME(g('Moon').sign) + '.' : 'Moon and Mars are in different signs.' })
  if (c.lagnaSign !== undefined) {
    for (const id of ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as BodyId[]) {
      const p = g(id); const strong = p.dignity === 'Exalted' || p.dignity === 'Own sign'; const kendra = [1, 4, 7, 10].includes(p.house!)
      const name = ({ Mars: 'Ruchaka', Mercury: 'Bhadra', Jupiter: 'Hamsa', Venus: 'Malavya', Saturn: 'Shasha' } as const)[id as 'Mars']
      out.push({ name: `${name} Yoga (Pancha Mahapurusha)`, present: strong && kendra, rule: `${id} in its own or exaltation sign AND in a kendra from the Lagna.`, detail: `${id} is ${p.dignity.toLowerCase()} in house ${p.house}.` })
    }
    const mars = g('Mars').house!
    const inList = [1, 2, 4, 7, 8, 12].includes(mars)
    out.push({ name: 'Mangal Dosha (Kuja Dosha)', present: inList, rule: 'Mars in the 1st, 2nd, 4th, 7th, 8th or 12th house from the Lagna. Traditions differ on which houses count and on cancellations; many astrologers also check from the Moon and Venus.', detail: `Mars is in house ${mars} from the Lagna.` })
  }
  return out
}
const VEDIC_NAME = (s: number) => ['Mesha','Vrishabha','Mithuna','Karka','Simha','Kanya','Tula','Vrishchika','Dhanu','Makara','Kumbha','Meena'][s]

/** Saturn's sidereal position relative to the natal Moon sign (Sade Sati = Saturn in 12th, 1st, or 2nd from Moon). */
export function sadeSati(natalMoonSign: number, at: Date, kind: Ayanamsa = 'lahiri') {
  const sat = signIndex(toSidereal(tropicalLongitude('Saturn', at), at, kind))
  const rel = ((sat - natalMoonSign + 12) % 12)
  const phase = rel === 11 ? 'First phase (Saturn in the 12th from natal Moon)' : rel === 0 ? 'Second phase (Saturn over natal Moon)' : rel === 1 ? 'Third phase (Saturn in the 2nd from natal Moon)' : null
  return { active: phase !== null, phase, saturnSign: sat }
}
export function gochar(natalMoonSign: number, at: Date, kind: Ayanamsa = 'lahiri') {
  return GRAHAS.map(id => {
    const lon = toSidereal(tropicalLongitude(id, at), at, kind)
    return { id, lon, sign: signIndex(lon), houseFromMoon: ((signIndex(lon) - natalMoonSign + 12) % 12) + 1, retrograde: isRetrograde(id, at) }
  })
}

// ---- Transits to a Western natal chart --------------------------------------
export function transitAspects(natal: WesternChart, at: Date) {
  const out: { transit: BodyId; natal: string; name: AspectName; orb: number }[] = []
  const TR: BodyId[] = ['Sun','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto']
  const natalPts = [...natal.planets.map(p => ({ id: p.id as string, lon: p.lon })), ...(natal.asc !== undefined ? [{ id: 'Asc', lon: natal.asc }] : [])]
  for (const t of TR) {
    const tl = tropicalLongitude(t, at)
    const tight = t === 'Sun' || t === 'Mercury' || t === 'Venus' || t === 'Mars' ? 3 : 2 // narrower orbs for transits
    for (const n of natalPts) {
      const sep = Math.abs(angDiff(tl, n.lon))
      for (const asp of ASPECTS) {
        if (asp.name === 'Quincunx') continue
        const orb = Math.abs(sep - asp.angle)
        if (orb <= tight) { out.push({ transit: t, natal: n.id, name: asp.name, orb: +orb.toFixed(2) }); break }
      }
    }
  }
  return out.sort((a, b) => a.orb - b.orb)
}
export { dailySpeed }
