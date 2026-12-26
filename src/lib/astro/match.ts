// Ashtakoota (Guna Milan) matching from each person's sidereal Moon, plus numerology concordance.
// Tables follow common North Indian usage; Vashya and Gana scoring differ between sources.
import { SIGN_LORD, nakshatraOf } from './charts'
import { signIndex, degInSign, BodyId } from './core'

export interface Koota { name: string; max: number; score: number; a: string; b: string; meaning: string }
const VARNA = ['Kshatriya', 'Vaishya', 'Shudra', 'Brahmin'] // by sign % 4: fire, earth, air, water
const VARNA_RANK: Record<string, number> = { Shudra: 1, Vaishya: 2, Kshatriya: 3, Brahmin: 4 }
const VASHYA_NAMES = ['Chatushpada', 'Manava', 'Jalachara', 'Vanachara', 'Keeta']
function vashya(lon: number): number {
  const s = signIndex(lon), second = degInSign(lon) >= 15
  if (s === 8) return second ? 0 : 1
  if (s === 9) return second ? 2 : 0
  return [0, 0, 1, 2, 3, 1, 1, 4, 1, 0, 1, 2][s]
}
const VASHYA_PTS = [[2, 1, 1, 0.5, 1], [1, 2, 0.5, 0, 1], [1, 0.5, 2, 1, 1], [0, 0, 0, 2, 0], [1, 1, 1, 0, 2]] // [A][B]

export const YONI_NAMES = ['Horse', 'Elephant', 'Sheep', 'Serpent', 'Dog', 'Cat', 'Rat', 'Cow', 'Buffalo', 'Tiger', 'Deer', 'Monkey', 'Mongoose', 'Lion']
const NAK_YONI = [0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1]
export const YONI_PTS = '4,2,2,3,2,2,2,1,0,1,3,3,2,1|2,4,3,3,2,2,2,2,3,1,2,3,2,0|2,3,4,2,1,2,1,3,3,1,2,0,3,1|3,3,2,4,2,1,1,1,1,2,2,2,0,2|2,2,1,2,4,2,1,2,2,1,0,2,1,1|2,2,2,1,2,4,0,2,2,1,3,3,2,1|2,2,1,1,1,0,4,2,2,2,2,2,1,2|1,2,3,1,2,2,2,4,3,0,3,2,2,1|0,3,3,1,2,2,2,3,4,1,2,2,2,1|1,1,1,2,1,1,2,0,1,4,1,1,2,1|3,2,2,2,0,3,2,3,2,1,4,2,2,1|3,3,0,2,2,3,2,2,2,1,2,4,3,2|2,2,3,0,1,2,1,2,2,2,2,3,4,2|1,0,1,2,1,1,2,1,1,1,1,2,2,4'.split('|').map(r => r.split(',').map(Number))

const FRIENDS: Partial<Record<BodyId, BodyId[]>> = { Sun: ['Moon', 'Mars', 'Jupiter'], Moon: ['Sun', 'Mercury'], Mars: ['Sun', 'Moon', 'Jupiter'], Mercury: ['Sun', 'Venus'], Jupiter: ['Sun', 'Moon', 'Mars'], Venus: ['Mercury', 'Saturn'], Saturn: ['Mercury', 'Venus'] }
const ENEMIES: Partial<Record<BodyId, BodyId[]>> = { Sun: ['Venus', 'Saturn'], Moon: [], Mars: ['Mercury'], Mercury: ['Moon'], Jupiter: ['Mercury', 'Venus'], Venus: ['Sun', 'Moon'], Saturn: ['Sun', 'Moon', 'Mars'] }
const rel = (x: BodyId, y: BodyId) => (FRIENDS[x]!.includes(y) ? 1 : ENEMIES[x]!.includes(y) ? -1 : 0)
function maitri(a: BodyId, b: BodyId) {
  if (a === b) return 5
  const k = [rel(a, b), rel(b, a)].sort().join()
  return ({ '1,1': 5, '0,1': 4, '0,0': 3, '-1,1': 1, '-1,0': 0.5, '-1,-1': 0 } as Record<string, number>)[k]
}
const GANA_NAMES = ['Deva', 'Manushya', 'Rakshasa']
const NAK_GANA = [0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0]
const GANA_PTS = [[6, 5, 1], [6, 6, 0], [0, 0, 6]] // [A (bride)][B (groom)]
const NADI_NAMES = ['Adi (Vata)', 'Madhya (Pitta)', 'Antya (Kapha)']
const nadi = (nak: number) => [0, 1, 2, 2, 1, 0][nak % 6]

/** a = the person taking the traditional "bride" role, b = the "groom" role. Sidereal Moon longitudes. */
export function ashtakoota(a: number, b: number) {
  const na = nakshatraOf(a).index, nb = nakshatraOf(b).index, sa = signIndex(a), sb = signIndex(b)
  const va = VARNA[sa % 4], vb = VARNA[sb % 4]
  const tara = (from: number, to: number) => ([3, 5, 7].includes((((to - from + 27) % 27) + 1) % 9) ? 0 : 1.5)
  const dist = ((sb - sa + 12) % 12) + 1
  const kootas: Koota[] = [
    { name: 'Varna', max: 1, score: VARNA_RANK[vb] >= VARNA_RANK[va] ? 1 : 0, a: va, b: vb, meaning: 'Temperament and working attitude' },
    { name: 'Vashya', max: 2, score: VASHYA_PTS[vashya(a)][vashya(b)], a: VASHYA_NAMES[vashya(a)], b: VASHYA_NAMES[vashya(b)], meaning: 'Mutual influence' },
    { name: 'Tara', max: 3, score: tara(na, nb) + tara(nb, na), a: nakshatraOf(a).name, b: nakshatraOf(b).name, meaning: 'Well-being, counted between birth nakshatras' },
    { name: 'Yoni', max: 4, score: YONI_PTS[NAK_YONI[na]][NAK_YONI[nb]], a: YONI_NAMES[NAK_YONI[na]], b: YONI_NAMES[NAK_YONI[nb]], meaning: 'Instinctive and physical affinity' },
    { name: 'Graha Maitri', max: 5, score: maitri(SIGN_LORD[sa], SIGN_LORD[sb]), a: SIGN_LORD[sa], b: SIGN_LORD[sb], meaning: 'Friendship between Moon-sign lords' },
    { name: 'Gana', max: 6, score: GANA_PTS[NAK_GANA[na]][NAK_GANA[nb]], a: GANA_NAMES[NAK_GANA[na]], b: GANA_NAMES[NAK_GANA[nb]], meaning: 'Disposition' },
    { name: 'Bhakoot', max: 7, score: [2, 12, 5, 9, 6, 8].includes(dist) ? 0 : 7, a: `sign ${sa + 1}`, b: `sign ${sb + 1}`, meaning: 'Relationship between the two Moon signs (2/12, 5/9 and 6/8 score zero)' },
    { name: 'Nadi', max: 8, score: nadi(na) === nadi(nb) ? 0 : 8, a: NADI_NAMES[nadi(na)], b: NADI_NAMES[nadi(nb)], meaning: 'Constitution; the same Nadi scores zero' },
  ]
  return { kootas, total: kootas.reduce((t, k) => t + k.score, 0), max: 36 }
}

const CONCORDS = [[1, 5, 7], [2, 4, 8], [3, 6, 9]]
export function numerologyMatch(a: number, b: number) {
  const base = (n: number) => (n > 9 ? Math.floor(n / 10) + (n % 10) : n)
  const x = base(a), y = base(b)
  if (x === y) return 'The same root number: you may recognise each other quickly, and also mirror each other\'s blind spots.'
  if (CONCORDS.some(g => g.includes(x) && g.includes(y))) return 'The same concord group: traditionally considered an easy, natural rhythm.'
  return 'Different concord groups: traditionally seen as complementary, needing more explicit communication.'
}
