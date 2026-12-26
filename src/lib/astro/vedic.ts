// Deeper Vedic calculations: divisional charts, house lordship, combustion, Ashtakavarga and doshas.
import { BodyId, signIndex, degInSign, angDiff } from './core'
import { VedicChart, VPlanet, SIGN_LORD, navamsaSign, dashamsaSign } from './charts'

export type Varga = 'D1' | 'D2' | 'D3' | 'D4' | 'D7' | 'D9' | 'D10' | 'D12' | 'D30'
export const VARGAS: Record<Varga, { name: string; use: string }> = {
  D1: { name: 'Rashi', use: 'the whole life; the main chart' }, D2: { name: 'Hora', use: 'resources and earnings' }, D3: { name: 'Drekkana', use: 'siblings and courage' },
  D4: { name: 'Chaturthamsa', use: 'home, property and fortune' }, D7: { name: 'Saptamsa', use: 'children and creative legacy' }, D9: { name: 'Navamsa', use: 'partnership and the inner strength of planets' },
  D10: { name: 'Dashamsa', use: 'career and public work' }, D12: { name: 'Dwadasamsa', use: 'parents and lineage' }, D30: { name: 'Trimsamsa', use: 'difficulties and how they are met' },
}
/** Parashari divisional sign for a sidereal longitude. */
export function vargaSign(lon: number, v: Varga): number {
  const s = signIndex(lon), d = degInSign(lon), odd = s % 2 === 0 // Aries (index 0) is the 1st, odd, sign
  switch (v) {
    case 'D1': return s
    case 'D2': return (d < 15) === odd ? 4 : 3
    case 'D3': return (s + 4 * Math.floor(d / 10)) % 12
    case 'D4': return (s + 3 * Math.floor(d / 7.5)) % 12
    case 'D7': return (s + (odd ? 0 : 6) + Math.floor(d / (30 / 7))) % 12
    case 'D9': return navamsaSign(lon)
    case 'D10': return dashamsaSign(lon)
    case 'D12': return (s + Math.floor(d / 2.5)) % 12
    case 'D30': {
      const t: [number, number][] = odd ? [[5, 0], [10, 10], [18, 8], [25, 2], [30, 6]] : [[5, 1], [12, 5], [20, 11], [25, 9], [30, 7]]
      return t.find(([end]) => d < end)![1]
    }
  }
}

// ---- Lordship & functional nature ------------------------------------------
export function housesRuled(planet: BodyId, lagnaSign: number): number[] {
  return Array.from({ length: 12 }, (_, i) => i + 1).filter(h => SIGN_LORD[(lagnaSign + h - 1) % 12] === planet)
}
/** A common simplified rule; schools differ. */
export function functionalNature(planet: BodyId, lagnaSign: number): string {
  if (planet === 'Rahu' || planet === 'Ketu') return 'Takes on the nature of its sign lord and companions'
  const h = housesRuled(planet, lagnaSign)
  if (h.includes(1)) return 'Lagna lord — supportive'
  const trine = h.some(x => x === 5 || x === 9), kendra = h.some(x => [4, 7, 10].includes(x)), hard = h.some(x => [3, 6, 11].includes(x))
  if (trine && kendra) return 'Yogakaraka (rules a trine and a kendra) — strongly supportive'
  if (trine) return 'Trine lord — supportive'
  if (hard) return 'Rules an effortful house (3, 6 or 11) — mixed to challenging'
  if (kendra) return 'Kendra lord — neutral, depends on placement'
  return 'Neutral'
}
const COMBUST_ORB: Partial<Record<BodyId, number>> = { Moon: 12, Mars: 17, Mercury: 14, Jupiter: 11, Venus: 10, Saturn: 15 }
export function isCombust(p: VPlanet, sun: VPlanet): boolean {
  const orb = COMBUST_ORB[p.id]
  return orb !== undefined && Math.abs(angDiff(p.lon, sun.lon)) < orb
}

// ---- Ashtakavarga (Parashari benefic places) --------------------------------
type Contributor = 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn' | 'Lagna'
const CONTRIB: Contributor[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Lagna']
const T = (s: string) => s.split('|').map(x => x.split(',').map(Number))
export const BAV_TABLE: Record<string, number[][]> = {
  Sun: T('1,2,4,7,8,9,10,11|3,6,10,11|1,2,4,7,8,9,10,11|3,5,6,9,10,11,12|5,6,9,11|6,7,12|1,2,4,7,8,9,10,11|3,4,6,10,11,12'),
  Moon: T('3,6,7,8,10,11|1,3,6,7,10,11|2,3,5,6,9,10,11|1,3,4,5,7,8,10,11|1,4,7,8,10,11,12|3,4,5,7,9,10,11|3,5,6,11|3,6,10,11'),
  Mars: T('3,5,6,10,11|3,6,11|1,2,4,7,8,10,11|3,5,6,11|6,10,11,12|6,8,11,12|1,4,7,8,9,10,11|1,3,6,10,11'),
  Mercury: T('5,6,9,11,12|2,4,6,8,10,11|1,2,4,7,8,9,10,11|1,3,5,6,9,10,11,12|6,8,11,12|1,2,3,4,5,8,9,11|1,2,4,7,8,9,10,11|1,2,4,6,8,10,11'),
  Jupiter: T('1,2,3,4,7,8,9,10,11|2,5,7,9,11|1,2,4,7,8,10,11|1,2,4,5,6,9,10,11|1,2,3,4,7,8,10,11|2,5,6,9,10,11|3,5,6,12|1,2,4,5,6,7,9,10,11'),
  Venus: T('8,11,12|1,2,3,4,5,8,9,11,12|3,5,6,9,11,12|3,5,6,9,11|5,8,9,10,11|1,2,3,4,5,8,9,10,11|3,4,5,8,9,10,11|1,2,3,4,5,8,9,11'),
  Saturn: T('1,2,4,7,8,10,11|3,6,11|3,5,6,10,11,12|6,8,9,10,11,12|5,6,11,12|6,11,12|3,5,6,11|1,3,4,6,10,11'),
}
/** Bindus per sign (0 = Aries) for each planet, plus the Sarvashtakavarga total. Needs a birth time (Lagna). */
export function ashtakavarga(c: VedicChart) {
  if (c.lagnaSign === undefined) return null
  const at: Record<Contributor, number> = Object.fromEntries(CONTRIB.map(k => [k, k === 'Lagna' ? c.lagnaSign! : c.planets.find(p => p.id === k)!.sign])) as Record<Contributor, number>
  const bav = Object.fromEntries(Object.entries(BAV_TABLE).map(([planet, rows]) => {
    const bins = Array(12).fill(0)
    rows.forEach((houses, i) => houses.forEach(h => bins[(at[CONTRIB[i]] + h - 1) % 12]++))
    return [planet, bins as number[]]
  }))
  const sav = Array.from({ length: 12 }, (_, s) => Object.values(bav).reduce((a, b) => a + b[s], 0))
  return { bav, sav }
}

/** Kaal Sarp: all seven visible planets on one side of the Rahu–Ketu axis. */
export function kaalSarp(c: VedicChart) {
  const rahu = c.planets.find(p => p.id === 'Rahu')!.lon
  const sides = c.planets.filter(p => p.id !== 'Rahu' && p.id !== 'Ketu').map(p => angDiff(p.lon, rahu) >= 0)
  const present = sides.every(Boolean) || sides.every(x => !x)
  return { name: 'Kaal Sarp Dosha', present, rule: 'All seven planets from Sun to Saturn on one side of the Rahu–Ketu axis. It is a later addition that classical texts such as Brihat Parashara Hora Shastra do not describe; many astrologers give it little weight.', detail: present ? 'All seven fall on one side of the axis.' : 'Planets are on both sides of the axis.' }
}
