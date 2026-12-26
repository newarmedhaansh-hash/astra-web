// Pythagorean numerology. Master numbers 11, 22, 33 are preserved when they appear during reduction.
const MASTER = [11, 22, 33]
export interface Reduction { value: number; steps: number[]; master: boolean }
export function reduce(n: number, keepMaster = true): Reduction {
  const steps = [n]
  while (n > 9 && !(keepMaster && MASTER.includes(n))) { n = String(n).split('').reduce((a, c) => a + Number(c), 0); steps.push(n) }
  return { value: n, steps, master: MASTER.includes(n) }
}
const digitSum = (n: number) => String(n).split('').reduce((a, c) => a + Number(c), 0)
/** Life Path: reduce month, day and year separately, then add and reduce. */
export function lifePath(y: number, m: number, d: number): Reduction {
  const parts = [reduce(m).value, reduce(d).value, reduce(digitSum(y)).value]
  const total = parts.reduce((a, b) => a + b, 0)
  const r = reduce(total)
  return { ...r, steps: [...parts, total, ...r.steps.slice(1)] }
}
export const birthdayNumber = (d: number) => reduce(d)
const MAP: Record<string, number> = {}
'AJS BKT CLU DMV ENW FOX GPY HQZ IR'.split(' ').forEach(g => g.split('').forEach(ch => (MAP[ch] = 'AJS BKT CLU DMV ENW FOX GPY HQZ IR'.split(' ').indexOf(g) + 1)))
const VOWELS = 'AEIOU'
function clean(name: string) { return name.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z ]/g, '') }
function sumLetters(name: string, pick: (ch: string, prev: string) => boolean) {
  // Y counts as a vowel only when not adjacent to another vowel (common Pythagorean convention) — documented in UI.
  const letters = clean(name).split(''); let t = 0
  letters.forEach((ch, i) => { if (ch !== ' ' && pick(ch, letters[i - 1] ?? ' ')) t += MAP[ch] })
  return t
}
const isVowel = (ch: string, i: string[], idx: number) => VOWELS.includes(ch) || (ch === 'Y' && !VOWELS.includes(i[idx - 1] ?? '') && !VOWELS.includes(i[idx + 1] ?? '') && false)
export function expression(name: string) { return reduce(sumLetters(name, () => true)) }
export function soulUrge(name: string) { return reduce(sumLetters(name, ch => VOWELS.includes(ch))) }
export function personality(name: string) { return reduce(sumLetters(name, ch => !VOWELS.includes(ch))) }
export function personalYear(m: number, d: number, year: number) { return reduce(reduce(m).value + reduce(d).value + reduce(digitSum(year)).value) }
export function personalMonth(m: number, d: number, year: number, curMonth: number) { return reduce(personalYear(m, d, year).value + curMonth) }
void isVowel

export const NUMBER_MEANINGS: Record<number, { title: string; theme: string; strengths: string; challenges: string }> = {
  1: { title: 'The Initiator', theme: 'Independence, leadership, new beginnings.', strengths: 'Self-reliant, original, decisive.', challenges: 'Can become stubborn or overly self-focused.' },
  2: { title: 'The Diplomat', theme: 'Cooperation, sensitivity, partnership.', strengths: 'Empathetic, patient, a natural mediator.', challenges: 'May avoid conflict or over-depend on approval.' },
  3: { title: 'The Communicator', theme: 'Expression, creativity, sociability.', strengths: 'Imaginative, expressive, optimistic.', challenges: 'May scatter energy or avoid depth.' },
  4: { title: 'The Builder', theme: 'Structure, discipline, practicality.', strengths: 'Reliable, organised, thorough.', challenges: 'Can be rigid or resistant to change.' },
  5: { title: 'The Explorer', theme: 'Freedom, change, curiosity.', strengths: 'Adaptable, adventurous, quick-minded.', challenges: 'May struggle with commitment or restlessness.' },
  6: { title: 'The Nurturer', theme: 'Responsibility, care, harmony.', strengths: 'Supportive, devoted, community-minded.', challenges: 'Can over-give or be controlling.' },
  7: { title: 'The Seeker', theme: 'Analysis, introspection, wisdom.', strengths: 'Thoughtful, perceptive, research-minded.', challenges: 'May withdraw or over-analyse.' },
  8: { title: 'The Achiever', theme: 'Ambition, authority, material mastery.', strengths: 'Strategic, resilient, organised.', challenges: 'Can overvalue status or work.' },
  9: { title: 'The Humanitarian', theme: 'Compassion, completion, idealism.', strengths: 'Generous, broad-minded, creative.', challenges: 'May struggle to let go or feel unappreciated.' },
  11: { title: 'Master 11 — The Illuminator', theme: 'Intuition, inspiration, heightened sensitivity.', strengths: 'Visionary and perceptive.', challenges: 'Nervous energy; reduces to 2 if the master intensity feels heavy.' },
  22: { title: 'Master 22 — The Master Builder', theme: 'Turning large visions into concrete results.', strengths: 'Practical idealism.', challenges: 'Pressure of high expectations; reduces to 4.' },
  33: { title: 'Master 33 — The Master Teacher', theme: 'Compassionate service and teaching.', strengths: 'Deep care for others.', challenges: 'Risk of self-sacrifice; reduces to 6.' },
}

// Chaldean name numbers use a different letter table (no letter equals 9) and are kept separate from Pythagorean.
const CHALDEAN = [1, 2, 3, 4, 5, 8, 3, 5, 1, 1, 2, 3, 4, 5, 7, 8, 1, 2, 3, 4, 6, 6, 6, 5, 1, 7] // A–Z
export function chaldean(name: string): { compound: number; reduced: Reduction } {
  const compound = clean(name).replace(/ /g, '').split('').reduce((t, ch) => t + CHALDEAN[ch.charCodeAt(0) - 65], 0)
  return { compound, reduced: reduce(compound) }
}
export const NUMBER_THEMES: Record<number, { relationships: string; career: string; growth: string }> = {
  1: { relationships: 'Values independence within partnership.', career: 'Initiating, leading, entrepreneurship.', growth: 'Practise asking for help.' },
  2: { relationships: 'Seeks closeness and mutual care.', career: 'Mediation, support roles, partnerships.', growth: 'Practise stating your own preference.' },
  3: { relationships: 'Needs playfulness and conversation.', career: 'Writing, performance, design, teaching.', growth: 'Practise finishing one thing.' },
  4: { relationships: 'Shows love through reliability.', career: 'Planning, engineering, operations.', growth: 'Practise flexibility.' },
  5: { relationships: 'Needs freedom and novelty.', career: 'Travel, sales, media, variety.', growth: 'Practise steady commitments.' },
  6: { relationships: 'Devoted and protective.', career: 'Care, education, hospitality.', growth: 'Practise receiving care.' },
  7: { relationships: 'Needs depth and quiet space.', career: 'Research, analysis, specialist work.', growth: 'Practise sharing before you are certain.' },
  8: { relationships: 'Loyal; may need to make time.', career: 'Management, finance, organisation-building.', growth: 'Practise rest without guilt.' },
  9: { relationships: 'Generous and idealistic.', career: 'Service, arts, social causes.', growth: 'Practise letting go.' },
  11: { relationships: 'Sensitive to subtle signals.', career: 'Inspiring, counselling, creative insight.', growth: 'Practise grounding routines.' },
  22: { relationships: 'Wants to build something together.', career: 'Large projects and institutions.', growth: 'Practise small steps.' },
  33: { relationships: 'Nurtures widely.', career: 'Teaching and compassionate service.', growth: 'Practise healthy boundaries.' },
}
