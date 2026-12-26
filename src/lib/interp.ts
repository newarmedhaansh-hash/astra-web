// Rule-based interpretation vocabulary. These are traditional keyword associations composed from the
// actual chart placement — they are deterministic text, not LLM output, and not predictions.
import type { BodyId } from './astro/core'
export const PLANET_THEME: Record<string, string> = {
  Sun: 'core identity, vitality and sense of purpose', Moon: 'emotional nature, instincts and need for security',
  Mercury: 'thinking, learning and communication', Venus: 'affection, values and what you find beautiful',
  Mars: 'drive, assertion and how you pursue goals', Jupiter: 'growth, optimism and search for meaning',
  Saturn: 'discipline, responsibility and long-term structure', Uranus: 'independence, change and originality',
  Neptune: 'imagination, ideals and sensitivity', Pluto: 'depth, transformation and intensity',
  Rahu: 'ambition and unfamiliar territory the chart pushes toward (north node / Rahu)', Ketu: 'detachment and areas of innate familiarity (south node / Ketu)',
  Chiron: 'sensitivity, healing and hard-won wisdom', SouthNode: 'habits and familiar ground (South Node)', 'North Node': 'direction of growth', Asc: 'outward manner and first impressions', MC: 'public role and vocation',
}
export const SIGN_STYLE = ['direct, energetic and initiating','steady, sensual and persistent','curious, versatile and communicative','protective, feeling and receptive','expressive, warm and proud','analytical, careful and service-oriented','balanced, relational and aesthetic','intense, private and determined','adventurous, candid and philosophical','ambitious, disciplined and practical','independent, inventive and detached','compassionate, imaginative and porous']
export const HOUSE_THEME = ['self and appearance','money and possessions','communication and siblings','home and roots','creativity and romance','work routines and health habits','partnerships','shared resources and transformation','travel, study and beliefs','career and reputation','friends and aspirations','solitude, rest and the unconscious']
export function placementText(id: string, sign: string, house?: number): string {
  const idx = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'].indexOf(sign)
  const base = `${id} relates to ${PLANET_THEME[id] ?? 'its traditional themes'}. In ${sign} it is expressed in a way that tends to be ${SIGN_STYLE[idx] ?? ''}.`
  return house ? `${base} In house ${house}, this is focused on ${HOUSE_THEME[house - 1]}.` : base
}
export const ASPECT_FEEL: Record<string, string> = {
  Conjunction: 'blends and intensifies', Opposition: 'creates tension that asks for balance', Trine: 'flows easily', Square: 'creates friction that motivates action', Sextile: 'offers supportive opportunity', Quincunx: 'asks for adjustment between unlike things',
}
export function aspectText(a: string, b: string, name: string) { return `${a} (${PLANET_THEME[a] ?? a}) ${ASPECT_FEEL[name]} with ${b} (${PLANET_THEME[b] ?? b}).` }
export const DISCLAIMER = 'Astrology is a symbolic tradition, not a scientific method. Readings are interpretations for reflection, not predictions or advice.'
export type { BodyId }

export const ordinal = (n: number) => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10 < 4 ? n % 10 : 0])
export const PLANET_ACTION: Record<string, string> = {
  Sun: 'puts a spotlight here', Moon: 'colours the mood here', Mercury: 'brings conversations, planning and decisions', Venus: 'favours harmony, pleasure and connection',
  Mars: 'adds energy and possibly friction', Jupiter: 'traditionally widens opportunity and learning', Saturn: 'asks for patience, structure and follow-through',
  Uranus: 'can shake up routines and invite experiment', Neptune: 'softens edges; dream, but check the details', Pluto: 'points to slow, deep change',
  Rahu: 'amplifies appetite and unfamiliar territory', Ketu: 'encourages stepping back and simplifying',
}
