// The library is assembled from the same data tables the calculators use, plus short original notes.
import { SIGNS, VEDIC_SIGNS, GLYPH } from './astro/core'
import { NAKSHATRAS, DASHA_ORDER, DASHA_YEARS, SIGN_LORD } from './astro/charts'
import { VARGAS } from './astro/vedic'
import { YONI_NAMES } from './astro/match'
import { PLANET_THEME, SIGN_STYLE, HOUSE_THEME, ASPECT_FEEL, ordinal } from './interp'
import { DECK, symbolism, SPREADS } from './tarot'
import { LINES, MOUNTS, SHAPES, HANDS } from './palm'
import { NUMBER_MEANINGS, NUMBER_THEMES } from './numerology'

export interface Article { id: string; cat: string; topic: string; level: 'Beginner' | 'Advanced'; title: string; body: string; related: string[] }
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const art = (cat: string, topic: string, title: string, body: string, level: Article['level'] = 'Beginner', related: string[] = []): Article => ({ id: slug(`${cat}-${title}`), cat, topic, level, title, body, related: related.map(slug) })
const ELEMENT = ['Fire', 'Earth', 'Air', 'Water'], MODE = ['Cardinal', 'Fixed', 'Mutable']

export const LIBRARY: Article[] = [
  art('Foundations', 'Basics', 'Start here: what a birth chart is', 'A birth chart is a map of where the Sun, Moon and planets appeared from your birthplace at your birth time. The zodiac says which sign each was in; the houses say which area of life it is read in; aspects describe the angles between them. Astrology is a symbolic tradition, not a scientific method.', 'Beginner', ['Foundations-Tropical vs sidereal zodiac', 'Western-House 1']),
  art('Foundations', 'Basics', 'Tropical vs sidereal zodiac', 'Western astrology uses the tropical zodiac, anchored to the March equinox. Vedic astrology uses the sidereal zodiac, anchored to the fixed stars. Precession has moved them apart by the ayanamsa, about 24° today, so many planets sit one sign earlier in the sidereal zodiac. Neither is "corrected" to the other; each has its own tradition.'),
  art('Foundations', 'Basics', 'Retrograde motion', 'For a while a planet appears to move backwards against the stars because of the relative motion of Earth. It is an effect of viewpoint. Astrologically it is associated with review and revisiting.'),
  art('Foundations', 'Basics', 'Why birth time matters', 'The Ascendant changes sign about every two hours, and divisional charts change every few minutes. Without a birth time, houses and the Ascendant cannot be known, and the Moon may be several degrees off.'),
  art('Foundations', 'Glossary', 'Glossary', 'Ascendant: sign rising in the east. Aspect: angle between planets. Ayanamsa: tropical–sidereal offset. Dasha: planetary time period. Dignity: how comfortable a planet is in a sign. Gochar: transits. House: one of twelve life areas. Lagna: Vedic Ascendant. Nakshatra: lunar mansion. Orb: allowed inexactness of an aspect. Rashi: sign, often the Moon sign. Tithi: lunar day. Transit: a planet\'s current position. Varga: divisional chart.'),
  ...Object.keys(PLANET_THEME).filter(k => k in GLYPH && !['Asc', 'SouthNode'].includes(k)).map(k => art(['Rahu', 'Ketu'].includes(k) ? 'Vedic' : 'Western', 'Planets', `${GLYPH[k as 'Sun']} ${k}`, `${k} is read as ${PLANET_THEME[k]}. In a chart, its sign shows the style, its house shows the area of life, and aspects show what it works with.`)),
  ...SIGNS.map((n, i) => art('Western', 'Zodiac signs', n, `${ELEMENT[i % 4]} element, ${MODE[i % 3].toLowerCase()} mode. Traditionally ${SIGN_STYLE[i]}. Traditional ruler: ${SIGN_LORD[i]}. Compare with the Vedic rashi ${VEDIC_SIGNS[i]}.`, 'Beginner', [`Vedic-${VEDIC_SIGNS[i]} (${n})`])),
  ...SIGNS.map((n, i) => art('Vedic', 'Rashis', `${VEDIC_SIGNS[i]} (${n})`, `The sidereal sign ruled by ${SIGN_LORD[i]}. Traditionally ${SIGN_STYLE[i]}. Your "rashi" usually means the sign of your Moon.`, 'Beginner', [`Western-${n}`])),
  ...HOUSE_THEME.map((t, i) => art('Western', 'Houses', `House ${i + 1}`, `The ${ordinal(i + 1)} house is read for ${t}. ${[1, 4, 7, 10].includes(i + 1) ? 'It is an angular (kendra) house, considered prominent.' : [5, 9].includes(i + 1) ? 'In Vedic terms it is a trine (trikona), considered supportive.' : [6, 8, 12].includes(i + 1) ? 'Vedic astrology calls it a dusthana, an effortful house.' : ''}`)),
  art('Western', 'Houses', 'House systems', 'Placidus divides time-based arcs between the angles, so houses vary in size and fail near the polar circles. Whole Sign makes each house one sign. Equal houses are 30° from the Ascendant.', 'Advanced'),
  ...Object.entries({ Conjunction: 0, Sextile: 60, Square: 90, Trine: 120, Quincunx: 150, Opposition: 180 }).map(([n, a]) => art('Western', 'Aspects', n, `Planets about ${a}° apart. A ${n.toLowerCase()} ${ASPECT_FEEL[n]}. The "orb" is how far from exact it may be.`)),
  art('Western', 'Techniques', 'Natal charts', 'The natal chart is cast for the exact moment and place of birth. Start with Sun, Moon and Rising sign, then houses, then the closest aspects.', 'Beginner'),
  art('Western', 'Techniques', 'Synastry and composite charts', 'Synastry compares one person\'s planets with another\'s. A composite chart takes the midpoint of each pair and reads the result as the relationship itself.', 'Advanced'),
  art('Western', 'Techniques', 'Secondary progressions', 'Each day after birth stands for a year of life. The progressed Sun moves about one degree a year and the progressed Moon changes sign about every two and a half years.', 'Advanced'),
  art('Western', 'Techniques', 'Solar returns', 'A chart for the moment the Sun returns to its natal degree each year, often cast for where you spend that birthday.', 'Advanced'),
  art('Western', 'Techniques', 'Transits', 'Where the planets are now compared with your birth chart. Slow planets (Jupiter outward) mark longer themes.'),
  ...NAKSHATRAS.map((n, i) => art('Vedic', 'Nakshatras', n, `Nakshatra ${i + 1} of 27, spanning ${(i * 40 / 3).toFixed(2)}° to ${((i + 1) * 40 / 3).toFixed(2)}° sidereal. Its Vimshottari lord is ${DASHA_ORDER[i % 9]}. It has four padas of 3°20′.`, 'Advanced', ['Vedic-Vimshottari Dasha'])),
  art('Vedic', 'Basics', 'Lagna (Ascendant)', 'The sidereal sign rising at birth. It starts the first house, and houses are usually counted by whole signs from it.'),
  art('Vedic', 'Dashas', 'Vimshottari Dasha', `A 120-year cycle of planetary periods: ${DASHA_ORDER.map(p => `${p} ${DASHA_YEARS[p]}`).join(', ')} years. The Moon's nakshatra at birth sets the starting point. Each period divides into Antardashas and Pratyantardashas.`),
  art('Vedic', 'Yogas', 'Yogas', 'A yoga is a named combination. Examples: Gaja Kesari (Jupiter in a kendra from the Moon), Budha-Aditya (Sun with Mercury), and the five Mahapurusha yogas (a planet in own or exalted sign in a kendra). Many yogas are common; strength matters.'),
  art('Vedic', 'Doshas', 'Doshas', 'Traditionally flagged conditions such as Mangal Dosha or Kaal Sarp. Rules and cancellations differ between schools, and a flag is not a verdict on a life or a marriage.'),
  art('Vedic', 'Transits', 'Gochar and Sade Sati', 'Gochar reads current planets from the natal Moon sign. Sade Sati is Saturn\'s roughly 7.5-year passage through the 12th, 1st and 2nd from the Moon, described as a period of testing and consolidation.'),
  art('Vedic', 'Basics', 'Graha drishti (aspects)', 'All planets aspect the 7th sign from them. Mars also aspects the 4th and 8th, Jupiter the 5th and 9th, Saturn the 3rd and 10th.', 'Advanced'),
  art('Vedic', 'Divisional charts', 'Divisional charts', Object.entries(VARGAS).map(([k, v]) => `${k} ${v.name}: ${v.use}.`).join(' '), 'Advanced'),
  art('Vedic', 'Techniques', 'Ashtakavarga', 'Each of seven planets receives points in certain signs from seven planets and the Lagna. The 337 total points show which signs are traditionally stronger for transits.', 'Advanced'),
  art('Vedic', 'Techniques', 'Ashtakoota matching', `Eight factors scored to 36: Varna 1, Vashya 2, Tara 3, Yoni 4 (${YONI_NAMES.join(', ')}), Graha Maitri 5, Gana 6, Bhakoot 7 and Nadi 8. A traditional count, not a prediction.`, 'Advanced'),
  ...Object.entries(LINES).map(([n, l]) => art('Palmistry', 'Lines', `${n} line`, `${l.where} Read for ${l.theme.toLowerCase()}. Long: ${l.long}. Short: ${l.short}. Curved: ${l.curved}. Straight: ${l.straight}.`)),
  ...Object.entries(MOUNTS).map(([n, t]) => art('Palmistry', 'Mounts', `Mount of ${n}`, `The fleshy pad associated with ${t}.`)),
  ...Object.entries(SHAPES).map(([n, t]) => art('Palmistry', 'Palm types', `${n} hand`, t)),
  art('Palmistry', 'Fingers', 'Finger shapes', 'Traditional palmistry reads long fingers as attention to detail and short fingers as speed; smooth joints as intuition and knotted joints as analysis. Index-to-ring length is often discussed; none of this is validated.'),
  art('Palmistry', 'Basics', 'Left and right hands', HANDS + ' Palmistry is not scientifically validated.'),
  art('Tarot', 'Basics', 'Major and Minor Arcana', 'The 78-card deck has 22 Major Arcana (large themes) and 56 Minor Arcana in four suits: Wands (energy), Cups (emotion), Swords (thought) and Pentacles (material life).'),
  art('Tarot', 'Basics', 'Spreads', Object.values(SPREADS).map(s => `${s.label}: ${s.positions.join(', ')}.`).join(' ')),
  ...DECK.map(c => art('Tarot', c.suit === 'Major' ? 'Major Arcana' : c.suit, c.name, `${symbolism(c)} Upright: ${c.upright} Reversed: ${c.reversed}`, c.suit === 'Major' ? 'Beginner' : 'Advanced')),
  ...Object.entries(NUMBER_MEANINGS).map(([n, m]) => art('Numerology', 'Numbers', `Number ${n}`, `${m.title}. ${m.theme} Strengths: ${m.strengths} Challenges: ${m.challenges} Relationships: ${NUMBER_THEMES[+n].relationships} Career: ${NUMBER_THEMES[+n].career}`)),
  art('Numerology', 'Methods', 'Calculation methods', 'Pythagorean maps A–Z to 1–9 in order. Chaldean uses a different table based on sound, with no letter worth 9. Do not mix the two. Master numbers 11, 22 and 33 are commonly kept.'),
  art('Numerology', 'Methods', 'Personal year cycles', 'Add your reduced birth month and day to the reduced current year. The nine-year cycle runs from beginnings (1) to completion (9).'),
]
