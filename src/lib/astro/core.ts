// Deterministic astronomical core. All positions come from astronomy-engine
// (a pure-TypeScript VSOP87/ELP-based ephemeris, MIT licensed). No LLM is involved.
import * as A from 'astronomy-engine'
import { chironLongitude } from './chiron'

export const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'] as const
export const SIGN_GLYPH = ['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓']
export const VEDIC_SIGNS = ['Mesha','Vrishabha','Mithuna','Karka','Simha','Kanya','Tula','Vrishchika','Dhanu','Makara','Kumbha','Meena']

export type BodyId = 'Sun'|'Moon'|'Mercury'|'Venus'|'Mars'|'Jupiter'|'Saturn'|'Uranus'|'Neptune'|'Pluto'|'Rahu'|'Ketu'|'Chiron'|'SouthNode'
export const WESTERN_BODIES: BodyId[] = ['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto']
export const GLYPH: Record<BodyId | 'Asc', string> = { Sun:'☉', Moon:'☽', Mercury:'☿', Venus:'♀', Mars:'♂', Jupiter:'♃', Saturn:'♄', Uranus:'♅', Neptune:'♆', Pluto:'♇', Rahu:'☊', Ketu:'☋', Chiron:'⚷', SouthNode:'☋', Asc:'Asc' }

export const norm = (d: number) => ((d % 360) + 360) % 360
export const rad = (d: number) => (d * Math.PI) / 180
export const deg = (r: number) => (r * 180) / Math.PI
export const signIndex = (lon: number) => Math.floor(norm(lon) / 30)
export const degInSign = (lon: number) => norm(lon) % 30
/** Signed shortest angular difference a-b in (-180,180] */
export const angDiff = (a: number, b: number) => { const d = norm(a - b); return d > 180 ? d - 360 : d }

export function fmtDeg(lon: number): string {
  const d = degInSign(lon); const whole = Math.floor(d); const m = Math.floor((d - whole) * 60)
  return `${whole}°${String(m).padStart(2, '0')}′`
}

const BODY_MAP: Record<string, A.Body> = {
  Sun: A.Body.Sun, Moon: A.Body.Moon, Mercury: A.Body.Mercury, Venus: A.Body.Venus, Mars: A.Body.Mars,
  Jupiter: A.Body.Jupiter, Saturn: A.Body.Saturn, Uranus: A.Body.Uranus, Neptune: A.Body.Neptune, Pluto: A.Body.Pluto,
}

/** Mean lunar node, tropical longitude (Meeus ch.47). Rahu = mean node, Ketu = opposite. */
export function meanNode(date: Date): number {
  const T = (A.MakeTime(date).tt) / 36525
  return norm(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T ** 3) / 467441)
}

/** Geocentric apparent tropical ecliptic longitude of date, in degrees. */
export function tropicalLongitude(id: BodyId, date: Date): number {
  if (id === 'Rahu') return meanNode(date)
  if (id === 'Ketu' || id === 'SouthNode') return norm(meanNode(date) + 180)
  if (id === 'Chiron') return chironLongitude(date)
  const v = A.GeoVector(BODY_MAP[id], date, true)
  return norm(A.Ecliptic(v).elon)
}

/** Retrograde if apparent longitude decreases over +/- 12h. Nodes are always retrograde (mean). */
export function isRetrograde(id: BodyId, date: Date): boolean {
  if (id === 'Sun' || id === 'Moon') return false
  if (id === 'Rahu' || id === 'Ketu' || id === 'SouthNode') return true
  const h = 12 * 3600 * 1000
  return angDiff(tropicalLongitude(id, new Date(date.getTime() + h)), tropicalLongitude(id, new Date(date.getTime() - h))) < 0
}

export function dailySpeed(id: BodyId, date: Date): number {
  const h = 12 * 3600 * 1000
  return angDiff(tropicalLongitude(id, new Date(date.getTime() + h)), tropicalLongitude(id, new Date(date.getTime() - h)))
}

export function trueObliquity(date: Date): number {
  return A.e_tilt(A.MakeTime(date)).tobl
}

/** Local apparent sidereal time in degrees (RAMC). */
export function ramc(date: Date, lonEast: number): number {
  return norm(A.SiderealTime(date) * 15 + lonEast)
}

export function ascendant(date: Date, lat: number, lonEast: number): number {
  const eps = rad(trueObliquity(date)); const th = rad(ramc(date, lonEast)); const phi = rad(lat)
  return norm(deg(Math.atan2(Math.cos(th), -(Math.sin(th) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps)))))
}
export function midheaven(date: Date, lonEast: number): number {
  const eps = rad(trueObliquity(date)); const th = rad(ramc(date, lonEast))
  return norm(deg(Math.atan2(Math.sin(th), Math.cos(th) * Math.cos(eps))))
}

export type HouseSystem = 'whole-sign' | 'placidus' | 'equal'

export interface Houses { system: HouseSystem; requested: HouseSystem; cusps: number[]; note?: string }

/** Returns 12 cusp longitudes (index 0 = house 1). */
export function computeHouses(date: Date, lat: number, lonEast: number, system: HouseSystem): Houses {
  const asc = ascendant(date, lat, lonEast)
  if (system === 'whole-sign') return { system, requested: system, cusps: Array.from({ length: 12 }, (_, i) => norm(Math.floor(asc / 30) * 30 + i * 30)) }
  if (system === 'equal') return { system, requested: system, cusps: Array.from({ length: 12 }, (_, i) => norm(asc + i * 30)) }
  // Placidus (semi-arc method). Undefined at extreme latitudes.
  if (Math.abs(lat) >= 66) {
    return { ...computeHouses(date, lat, lonEast, 'whole-sign'), requested: 'placidus', note: 'Placidus is undefined above ~66° latitude; Whole Sign houses were used instead.' }
  }
  const eps = rad(trueObliquity(date)); const R = ramc(date, lonEast); const phi = rad(lat)
  const mc = midheaven(date, lonEast)
  const cusp = (offset: (dsa: number) => number): number => {
    let lam = 0
    let ra = R + 30
    let decl = 0
    for (let i = 0; i < 40; i++) {
      const dsa = deg(Math.acos(Math.max(-1, Math.min(1, -Math.tan(phi) * Math.tan(decl)))))
      ra = R + offset(dsa)
      lam = Math.atan2(Math.sin(rad(ra)), Math.cos(rad(ra)) * Math.cos(eps) + Math.tan(decl) * Math.sin(eps))
      decl = Math.asin(Math.sin(eps) * Math.sin(lam))
    }
    return norm(deg(lam))
  }
  const c11 = cusp(d => d / 3)
  const c12 = cusp(d => (2 * d) / 3)
  const c2 = cusp(d => 180 - (2 * (180 - d)) / 3)
  const c3 = cusp(d => 180 - (180 - d) / 3)
  const cusps = [asc, c2, c3, norm(mc + 180), norm(c11 + 180), norm(c12 + 180), norm(asc + 180), norm(c2 + 180), norm(c3 + 180), mc, c11, c12]
  return { system, requested: system, cusps }
}

/** House number (1-12) a longitude falls in given cusps. */
export function houseOf(lon: number, cusps: number[]): number {
  for (let i = 0; i < 12; i++) {
    const start = cusps[i]; const end = cusps[(i + 1) % 12]
    const span = norm(end - start); const off = norm(lon - start)
    if (off < span) return i + 1
  }
  return 1
}

// ---- Ayanamsa -------------------------------------------------------------
export type Ayanamsa = 'lahiri' | 'raman' | 'kp' | 'fagan'
export const AYANAMSA_LABEL: Record<Ayanamsa, string> = { lahiri: 'Lahiri (Chitrapaksha)', raman: 'B. V. Raman', kp: 'Krishnamurti (KP)', fagan: 'Fagan–Bradley' }
/** Value at J2000 in degrees. Lahiri is the standard value; the others follow the published Swiss Ephemeris epoch values. */
const AYANAMSA_J2000: Record<Ayanamsa, number> = { lahiri: 23 + 51 / 60 + 11 / 3600, raman: 22.410791, kp: 23.76024, fagan: 24.7403 }
/** Epoch value + IAU general precession in longitude. */
export function ayanamsaValue(date: Date, kind: Ayanamsa = 'lahiri'): number {
  const T = (A.MakeTime(date).tt) / 36525
  return AYANAMSA_J2000[kind] + (5028.796195 * T + 1.1054348 * T * T) / 3600
}
export const toSidereal = (trop: number, date: Date, kind: Ayanamsa = 'lahiri') => norm(trop - ayanamsaValue(date, kind))

// ---- Time zone handling ---------------------------------------------------
/** Offset in minutes (local - UTC) for an IANA zone at a UTC instant, using the tz database bundled in the runtime (historical rules included). */
export function tzOffsetMinutes(zone: string, utc: Date): number {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
  const p: Record<string, number> = {}
  for (const x of f.formatToParts(utc)) if (x.type !== 'literal') p[x.type] = Number(x.value)
  const asUTC = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
  return Math.round((asUTC - Math.floor(utc.getTime() / 1000) * 1000) / 60000)
}

export interface LocalToUtc { utc: Date; offsetMinutes: number; ambiguous: boolean; nonexistent: boolean }
/** Convert wall-clock birth time in an IANA zone to UTC. Flags DST gaps/overlaps. */
export function localToUtc(y: number, mo: number, d: number, h: number, mi: number, zone: string): LocalToUtc {
  const guess = Date.UTC(y, mo - 1, d, h, mi)
  const candidates = new Set<number>()
  for (const probe of [-24, -12, 0, 12, 24]) { // offsets observed around the date
    candidates.add(tzOffsetMinutes(zone, new Date(guess + probe * 3600000)))
  }
  const valid: number[] = []
  for (const off of candidates) {
    const utc = guess - off * 60000
    if (tzOffsetMinutes(zone, new Date(utc)) === off) valid.push(off)
  }
  if (valid.length === 0) { // DST gap: time does not exist. Use the offset before the gap.
    const off = Math.min(...candidates)
    return { utc: new Date(guess - off * 60000), offsetMinutes: off, ambiguous: false, nonexistent: true }
  }
  const off = Math.max(...valid) // ambiguous: pick the earlier instant (DST side)
  return { utc: new Date(guess - off * 60000), offsetMinutes: off, ambiguous: valid.length > 1, nonexistent: false }
}
