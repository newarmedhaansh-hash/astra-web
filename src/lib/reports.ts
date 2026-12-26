// Rule-based reports. Every sentence is tied to a calculated placement; wording is traditional keyword material.
import { BodyId, signIndex, SIGNS, VEDIC_SIGNS } from './astro/core'
import { VedicChart, WesternChart, SIGN_LORD, currentDasha } from './astro/charts'
import { housesRuled, functionalNature, isCombust, vargaSign, Varga } from './astro/vedic'
import { HOUSE_THEME, PLANET_THEME, SIGN_STYLE, ASPECT_FEEL, ordinal } from './interp'

export interface Report { title: string; paragraphs: string[] }
const VEDIC_AREAS: { title: string; houses: number[]; karakas: BodyId[]; varga?: Varga }[] = [
  { title: 'Personality & temperament', houses: [1], karakas: ['Moon', 'Sun'] },
  { title: 'Education & learning', houses: [4, 5], karakas: ['Mercury', 'Jupiter'] },
  { title: 'Career & professional development', houses: [10], karakas: ['Saturn', 'Sun'], varga: 'D10' },
  { title: 'Relationships', houses: [7], karakas: ['Venus'], varga: 'D9' },
  { title: 'Family & social life', houses: [4, 11], karakas: ['Moon'], varga: 'D12' },
  { title: 'Financial themes', houses: [2, 11], karakas: ['Jupiter'], varga: 'D2' },
  { title: 'Personal development', houses: [9, 12], karakas: ['Jupiter', 'Saturn'] },
]
export function vedicReports(v: VedicChart, at = new Date()): Report[] {
  if (v.lagnaSign === undefined) return []
  const L = v.lagnaSign, g = (id: BodyId) => v.planets.find(p => p.id === id)!
  const DRISHTI: Record<string, number[]> = { Mars: [4, 7, 8], Jupiter: [5, 7, 9], Saturn: [3, 7, 10] }
  const aspectsOnSign = (sign: number) => v.planets.filter(p => p.id !== 'Rahu' && p.id !== 'Ketu' && (DRISHTI[p.id] ?? [7]).some(n => (p.sign + n - 1) % 12 === sign)).map(p => p.id)
  const out: Report[] = VEDIC_AREAS.map(a => {
    const paragraphs: string[] = []
    for (const h of a.houses) {
      const sign = (L + h - 1) % 12, lord = g(SIGN_LORD[sign]), inside = v.planets.filter(p => p.house === h).map(p => p.id), seen = aspectsOnSign(sign)
      paragraphs.push(`The ${ordinal(h)} house (${HOUSE_THEME[h - 1]}) is ${VEDIC_SIGNS[sign]}, so its tone tends to be ${SIGN_STYLE[sign]}. Its lord ${lord.id} sits in the ${ordinal(lord.house!)} house in ${VEDIC_SIGNS[lord.sign]} (${lord.dignity.toLowerCase()}${isCombust(lord, g('Sun')) ? ', combust' : ''}), linking this area with ${HOUSE_THEME[lord.house! - 1]}.`)
      if (inside.length) paragraphs.push(`${inside.join(', ')} ${inside.length > 1 ? 'occupy' : 'occupies'} this house, bringing ${inside.map(i => PLANET_THEME[i]).join('; ')}.`)
      if (seen.length) paragraphs.push(`It is aspected by ${seen.join(', ')}.`)
    }
    for (const k of a.karakas) { const p = g(k); paragraphs.push(`${k}, a traditional significator here, is in ${VEDIC_SIGNS[p.sign]}, house ${p.house} (${p.dignity.toLowerCase()}; ${functionalNature(k, L).toLowerCase()}).`) }
    if (a.varga) paragraphs.push(`In the ${a.varga} divisional chart, ${a.karakas.map(k => `${k} falls in ${VEDIC_SIGNS[vargaSign(g(k).lon, a.varga!)]}`).join(' and ')}.`)
    return { title: a.title, paragraphs }
  })
  const cur = currentDasha(v.dasha, at)
  if (cur) out.push({ title: 'Current planetary periods', paragraphs: [cur.md, cur.ad, cur.pd].flatMap((d, i) => {
    if (!d) return []
    const p = g(d.lord), ruled = housesRuled(d.lord, L)
    return [`${['Mahadasha', 'Antardasha', 'Pratyantardasha'][i]} of ${d.lord} (until ${d.end.toISOString().slice(0, 10)}): it sits in house ${p.house} (${HOUSE_THEME[p.house! - 1]})${ruled.length ? ` and rules house ${ruled.join(' and ')}` : ''}, so these topics are traditionally emphasised.`]
  }) })
  return out
}

export function westernReports(w: WesternChart): Report[] {
  const g = (id: BodyId) => w.planets.find(p => p.id === id)!
  const line = (id: BodyId) => { const p = g(id); return `${id} in ${SIGNS[p.sign]}${p.house ? `, house ${p.house}` : ''}: ${PLANET_THEME[id]} tends to be ${SIGN_STYLE[p.sign]}${p.house ? `, focused on ${HOUSE_THEME[p.house - 1]}` : ''}.` }
  const asp = (ids: string[]) => w.aspects.filter(a => ids.includes(a.a) || ids.includes(a.b)).slice(0, 4).map(a => `${a.a} ${a.name.toLowerCase()} ${a.b} (orb ${a.orb}°) ${ASPECT_FEEL[a.name]}.`)
  const tense = w.aspects.filter(a => a.name === 'Square' || a.name === 'Opposition').slice(0, 3), easy = w.aspects.filter(a => a.name === 'Trine' || a.name === 'Sextile').slice(0, 3)
  return [
    { title: 'Personality', paragraphs: [line('Sun'), ...(w.asc !== undefined ? [`Rising sign ${SIGNS[signIndex(w.asc)]}: first impressions tend to be ${SIGN_STYLE[signIndex(w.asc)]}.`] : []), ...asp(['Sun', 'Asc'])] },
    { title: 'Emotional patterns', paragraphs: [line('Moon'), ...asp(['Moon'])] },
    { title: 'Communication style', paragraphs: [line('Mercury'), ...asp(['Mercury'])] },
    { title: 'Love & relationships', paragraphs: [line('Venus'), line('Mars'), ...asp(['Venus'])] },
    { title: 'Career interests', paragraphs: [...(w.mc !== undefined ? [`Midheaven in ${SIGNS[signIndex(w.mc)]}: public work may suit a style that is ${SIGN_STYLE[signIndex(w.mc)]}.`] : []), line('Saturn'), ...asp(['MC'])] },
    { title: 'Strengths & challenges', paragraphs: [...easy.map(a => `Strength: ${a.a} ${a.name.toLowerCase()} ${a.b} flows easily.`), ...tense.map(a => `Challenge: ${a.a} ${a.name.toLowerCase()} ${a.b} ${ASPECT_FEEL[a.name]}.`)] },
    { title: 'Personal development', paragraphs: [line('Jupiter'), line('Saturn'), line('Chiron'), line('Rahu').replace('Rahu', 'North Node')] },
  ]
}
