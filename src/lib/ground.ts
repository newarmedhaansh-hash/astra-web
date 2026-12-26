// Builds the verified, deterministic context the model is allowed to interpret. The model never calculates.
import { SavedProfile, Prefs, SavedTarot } from './store'
import { westernChart, vedicChart, transitAspects, currentDasha, sadeSati, gochar, SIGN_LORD } from './astro/charts'
import { SIGNS, VEDIC_SIGNS, signIndex } from './astro/core'
import { lifePath } from './numerology'

export function contextText(p: SavedProfile, prefs: Prefs, tarot?: SavedTarot, now = new Date()): string {
  const w = westernChart(p, prefs.houseSystem), v = vedicChart(p, prefs.ayanamsa), cur = currentDasha(v.dasha, now), ss = sadeSati(v.moonSign, now, prefs.ayanamsa)
  const vs = (i: number) => `${VEDIC_SIGNS[i]} (= ${SIGNS[i]})`
  const h = (n?: number) => (n ? `, house ${n}` : '')
  const sun = w.planets.find(x => x.id === 'Sun')!, moon = w.planets.find(x => x.id === 'Moon')!
  return [
    'KEY FACTS (copy these exactly):',
    `- Western Moon sign: ${SIGNS[moon.sign]}`,
    `- Vedic Moon sign (Rashi): ${vs(v.moonSign)}`,
    `- Western Sun sign: ${SIGNS[sun.sign]}`,
    `- Vedic Sun sign: ${vs(v.planets[0].sign)}`,
    `- Western rising sign: ${w.asc !== undefined ? SIGNS[signIndex(w.asc)] : 'unknown'}; Vedic Lagna: ${v.lagnaSign !== undefined ? vs(v.lagnaSign) : 'unknown'}`,
    cur ? `- Current Mahadasha: ${cur.md.lord} (ends ${cur.md.end.toISOString().slice(0, 10)}); current Antardasha: ${cur.ad?.lord} (ends ${cur.ad?.end.toISOString().slice(0, 10)})` : '',
    `- Life Path number: ${lifePath(p.year, p.month, p.day).value}`,
    'DETAILS:',
    `Birth ${p.year}-${p.month}-${p.day}; birth time ${v.timeKnown ? 'known' : 'UNKNOWN'}.`,
    ...w.planets.filter(x => x.id !== 'SouthNode').map(x => `Western ${x.id === 'Rahu' ? 'North Node' : x.id}: ${SIGNS[x.sign]}${h(x.house)}${x.retrograde && x.id !== 'Rahu' ? ', retrograde' : ''}`),
    `Western aspects: ${w.aspects.slice(0, 8).map(a => `${a.a} ${a.name} ${a.b}`).join('; ')}`,
    ...v.planets.map(g => `Vedic ${g.id}: ${vs(g.sign)}${h(g.house)}, ${g.nakshatra.name} pada ${g.nakshatra.pada}, ${g.dignity === '—' ? 'no dignity' : g.dignity}`),
    w.houses ? `Western house signs: ${w.houses.cusps.map((c, i) => `${i + 1}=${SIGNS[signIndex(c)]}`).join(', ')}` : '',
    v.lagnaSign !== undefined ? `Vedic house signs (house=sign, lord): ${Array.from({ length: 12 }, (_, i) => `${i + 1}=${SIGNS[(v.lagnaSign! + i) % 12]} (${SIGN_LORD[(v.lagnaSign! + i) % 12]})`).join(', ')}` : '',
    `Sade Sati: ${ss.active ? ss.phase : 'not active'}.`,
    `Western transits today (${now.toISOString().slice(0, 10)}): ${transitAspects(w, now).slice(0, 5).map(t => `${t.transit} ${t.name} natal ${t.natal}`).join('; ') || 'none tight'}`,
    `Vedic transits from natal Moon: ${gochar(v.moonSign, now, prefs.ayanamsa).map(g => `${g.id} in house ${g.houseFromMoon}`).join(', ')}`,
    tarot ? `Last saved tarot reading (${tarot.spread}${tarot.question ? `, question: ${tarot.question}` : ''}): ${tarot.cards.map(c => `${c.position} = ${c.name}${c.reversed ? ' reversed' : ''}`).join('; ')}` : '',
  ].filter(Boolean).join('\n')
}
export const SYSTEM_PROMPT = `Chart placements are from the moment of birth; never call them current. Only transits, Sade Sati and dashas describe the present. You are ASTRA, a thoughtful astrology guide covering Vedic (sidereal) and Western (tropical) traditions, tarot and numerology.
RULES:
- Interpret ONLY the data in the CONTEXT block. Never calculate or guess positions, houses, dashas or dates. If something is not there, say you don't have it.
- Name the placement behind each statement. Keep Vedic and Western separate and say which you are using.
- Present everything as traditional interpretation for reflection, never fact or prediction. No absolutes, no fear.
- Never diagnose, advise on medication, give definitive financial or legal instructions, or predict death, illness or disaster. For those, kindly point to qualified professionals.
- Be warm and clear, and explain jargon simply.`
export const systemMessage = (context: string, prefs: Prefs) => `${SYSTEM_PROMPT}\nUser preferences: tradition=${prefs.tradition}, style=${prefs.style}, focus=${prefs.focus}.\n\nCONTEXT (verified calculations):\n${context}`
