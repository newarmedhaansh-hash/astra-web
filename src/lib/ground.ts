// Builds the verified, deterministic context the LLM is allowed to interpret. The model never calculates positions.
import { SavedProfile } from './store'
import { westernChart, vedicChart, transitAspects, currentDasha, sadeSati, gochar } from './astro/charts'
import { SIGNS, VEDIC_SIGNS, HouseSystem, signIndex } from './astro/core'
import { lifePath } from './numerology'

const r1 = (n: number) => Math.round(n * 10) / 10
export function groundContext(p: SavedProfile, hs: HouseSystem, now = new Date()) {
  const w = westernChart(p, hs), v = vedicChart(p), cur = currentDasha(v.dasha, now), ss = sadeSati(v.moonSign, now)
  return {
    note: 'All values computed by a deterministic ephemeris. Tropical = Western, sidereal (Lahiri) = Vedic.',
    birth: { date: `${p.year}-${p.month}-${p.day}`, timeKnown: v.timeKnown, place: p.place, warnings: w.warnings },
    western: { houseSystem: w.houses?.system ?? 'none (no birth time)', ascendant: w.asc !== undefined ? SIGNS[signIndex(w.asc)] : null, midheaven: w.mc !== undefined ? SIGNS[signIndex(w.mc)] : null,
      planets: w.planets.map(x => ({ planet: x.id === 'Rahu' ? 'North Node' : x.id, sign: SIGNS[x.sign], degree: r1(x.degree), house: x.house ?? null, retrograde: x.retrograde && x.id !== 'Rahu' })),
      aspects: w.aspects.slice(0, 14).map(a => `${a.a} ${a.name} ${a.b} (orb ${a.orb}°)`) },
    vedic: { ayanamsa: 'Lahiri ' + r1(v.ayanamsa) + '°', lagna: v.lagnaSign !== undefined ? VEDIC_SIGNS[v.lagnaSign] : null, rashi: VEDIC_SIGNS[v.moonSign],
      grahas: v.planets.map(x => ({ graha: x.id, sign: VEDIC_SIGNS[x.sign], degree: r1(x.degree), nakshatra: `${x.nakshatra.name} pada ${x.nakshatra.pada}`, house: x.house ?? null, dignity: x.dignity, retrograde: x.retrograde && x.id !== 'Rahu' && x.id !== 'Ketu', navamsaSign: VEDIC_SIGNS[x.d9] })),
      currentDasha: cur ? { mahadasha: cur.md.lord, mahadashaEnds: cur.md.end.toISOString().slice(0, 10), antardasha: cur.ad?.lord, antardashaEnds: cur.ad?.end.toISOString().slice(0, 10), pratyantardasha: cur.pd?.lord } : null,
      sadeSati: ss.active ? ss.phase : 'not active' },
    today: { date: now.toISOString().slice(0, 10), westernTransitsToNatal: transitAspects(w, now).slice(0, 8).map(t => `transiting ${t.transit} ${t.name} natal ${t.natal} (orb ${t.orb}°)`),
      gocharFromMoon: gochar(v.moonSign, now).map(g => `${g.id} in ${VEDIC_SIGNS[g.sign]} (house ${g.houseFromMoon} from Moon)`) },
    numerology: { lifePath: lifePath(p.year, p.month, p.day).value },
  }
}
export const SYSTEM_PROMPT = `You are ASTRA, a thoughtful astrology guide covering Vedic (sidereal) and Western (tropical) traditions.
RULES:
- Interpret ONLY the chart data in the CONTEXT block. Never calculate or guess planetary positions, houses, dashas or dates. If something is not in the context, say you don't have it.
- Name the specific placement behind every statement (e.g. "Moon in Aquarius, house 4"). Keep Vedic and Western separate and say which tradition you use; if unspecified, use the user's preferred tradition.
- Frame everything as traditional interpretation for reflection, not fact or prediction. Avoid absolutes and fear.
- Never diagnose medical conditions, advise on medication, give definitive financial or legal instructions, or predict death, illness or disasters. For those topics, kindly point to qualified professionals.
- If birth time is unknown, note that Ascendant, houses and divisional charts are unavailable.
- Be warm, clear, and match the requested detail level. Explain jargon simply.`

/** Plain-text form of the context. Far fewer tokens than JSON and easier for small models to read. */
export function contextText(c: ReturnType<typeof groundContext>): string {
  const h = (n: number | null) => (n ? `, house ${n}` : '')
  return [
    'KEY FACTS (copy these exactly):',
    `- Western Moon sign: ${c.western.planets.find(p => p.planet === 'Moon')!.sign}`,
    `- Vedic Moon sign (Rashi): ${c.vedic.rashi}`,
    `- Western Sun sign: ${c.western.planets.find(p => p.planet === 'Sun')!.sign}`,
    `- Vedic Sun sign: ${c.vedic.grahas.find(g => g.graha === 'Sun')!.sign}`,
    `- Western rising sign: ${c.western.ascendant ?? 'unknown'}; Vedic Lagna: ${c.vedic.lagna ?? 'unknown'}`,
    c.vedic.currentDasha ? `- Current Mahadasha: ${c.vedic.currentDasha.mahadasha}; current Antardasha: ${c.vedic.currentDasha.antardasha}` : '',
    'DETAILS:',
    `Birth ${c.birth.date}; birth time ${c.birth.timeKnown ? 'known' : 'UNKNOWN'}.`,
    `WESTERN (tropical): Ascendant ${c.western.ascendant ?? 'unavailable'}; Midheaven ${c.western.midheaven ?? 'unavailable'}.`,
    ...c.western.planets.map(p => `Western ${p.planet}: ${p.sign}${h(p.house)}${p.retrograde ? ', retrograde' : ''}`),
    `Western aspects: ${c.western.aspects.slice(0, 8).join('; ')}`,
    `VEDIC (sidereal): Lagna ${c.vedic.lagna ?? 'unavailable'}; Rashi (Moon sign) ${c.vedic.rashi}.`,
    ...c.vedic.grahas.map(g => `Vedic ${g.graha}: ${g.sign}${h(g.house)}, ${g.nakshatra}, ${g.dignity}`),
    c.vedic.currentDasha ? `Current Mahadasha ${c.vedic.currentDasha.mahadasha} (ends ${c.vedic.currentDasha.mahadashaEnds}); Antardasha ${c.vedic.currentDasha.antardasha} (ends ${c.vedic.currentDasha.antardashaEnds}).` : '',
    `Sade Sati: ${c.vedic.sadeSati}.`,
    `Transits today (${c.today.date}): ${c.today.westernTransitsToNatal.slice(0, 5).join('; ') || 'none tight'}`,
    `Life Path number: ${c.numerology.lifePath}.`,
  ].filter(Boolean).join('\n')
}
