export interface Card { name: string; suit: 'Major' | 'Wands' | 'Cups' | 'Swords' | 'Pentacles'; num: number; upright: string; reversed: string }
const major: [string, string, string][] = [
  ['The Fool','New beginnings, spontaneity, trust in the unknown.','Recklessness, hesitation, naïveté.'],
  ['The Magician','Skill, focus, turning intention into action.','Scattered effort, manipulation, untapped potential.'],
  ['The High Priestess','Intuition, inner knowing, mystery.','Ignoring intuition, secrets, disconnection.'],
  ['The Empress','Nurture, abundance, creativity.','Smothering, creative block, neglecting self-care.'],
  ['The Emperor','Structure, authority, stability.','Rigidity, control, lack of discipline.'],
  ['The Hierophant','Tradition, teaching, shared values.','Dogma, rebellion, questioning convention.'],
  ['The Lovers','Choice, alignment of values, connection.','Misalignment, indecision, imbalance.'],
  ['The Chariot','Determination, willpower, forward drive.','Lack of direction, aggression, loss of control.'],
  ['Strength','Courage, patience, gentle resilience.','Self-doubt, raw force, depleted energy.'],
  ['The Hermit','Solitude, reflection, inner guidance.','Isolation, withdrawal, refusing advice.'],
  ['Wheel of Fortune','Cycles, change, turning points.','Resisting change, feeling stuck in a pattern.'],
  ['Justice','Fairness, accountability, clarity.','Avoiding responsibility, bias, imbalance.'],
  ['The Hanged Man','Pause, surrender, a new perspective.','Stalling, needless sacrifice, resistance.'],
  ['Death','Endings that clear space, transformation.','Clinging to what is over, fear of change.'],
  ['Temperance','Balance, moderation, integration.','Excess, impatience, imbalance.'],
  ['The Devil','Attachment, habit, what binds us.','Release, reclaiming agency, breaking patterns.'],
  ['The Tower','Sudden upheaval, truth revealed.','Avoiding necessary change, delayed collapse.'],
  ['The Star','Hope, renewal, quiet faith.','Discouragement, disconnection from hope.'],
  ['The Moon','Uncertainty, dreams, the subconscious.','Confusion clearing, facing fears, illusion lifting.'],
  ['The Sun','Joy, vitality, clarity.','Temporary gloom, overconfidence, dimmed optimism.'],
  ['Judgement','Reckoning, calling, forgiveness.','Self-criticism, ignoring the call, doubt.'],
  ['The World','Completion, wholeness, integration.','Unfinished business, lack of closure.'],
]
const rank = ['Ace','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Page','Knight','Queen','King']
const rankUp = ['a seed of new potential','choice and balance','early growth and collaboration','stability and pause','conflict or loss to work through','harmony and support','assessment and perseverance','movement and mastery of craft','near-completion and resilience','culmination and its weight','curiosity and a message','pursuit and commitment','mature, inward command','mature, outward authority']
const rankRev = ['a missed or delayed opening','indecision or imbalance','friction in cooperation','restlessness or stagnation','a conflict easing or being avoided','imbalance in giving and receiving','doubt or impatience','scattered effort','vulnerability or burnout','overload or release of a burden','immaturity or a blocked message','haste or inconsistency','insecurity or emotional imbalance','misuse of control']
const suitTheme = { Wands: 'energy, ambition and creative drive', Cups: 'emotion, relationships and intuition', Swords: 'thought, truth and conflict', Pentacles: 'work, money and the material world' } as const
export const DECK: Card[] = [
  ...major.map(([name, upright, reversed], i) => ({ name, suit: 'Major' as const, num: i, upright, reversed })),
  ...(Object.keys(suitTheme) as (keyof typeof suitTheme)[]).flatMap(suit => rank.map((r, i) => ({
    name: `${r} of ${suit}`, suit, num: i + 1,
    upright: `In the realm of ${suitTheme[suit]}: ${rankUp[i]}.`, reversed: `In the realm of ${suitTheme[suit]}: ${rankRev[i]}.`,
  }))),
]
export const SPREADS: Record<string, { label: string; positions: string[] }> = {
  single: { label: 'Single card', positions: ['Focus'] },
  three: { label: 'Past · Present · Future', positions: ['Past', 'Present', 'Future'] },
  relationship: { label: 'Relationship', positions: ['You', 'The other person', 'The connection', 'Challenge', 'Possible direction'] },
  career: { label: 'Career reflection', positions: ['Where I am', 'What energises me', 'What blocks me', 'Next step'] },
  growth: { label: 'Personal growth', positions: ['Strength', 'Lesson', 'Shadow', 'Practice', 'Outcome if I commit'] },
}
/** Unbiased Fisher–Yates with crypto randomness. */
export function draw(n: number): { card: Card; reversed: boolean }[] {
  const deck = [...DECK]; const rnd = (m: number) => { const b = new Uint32Array(1); const lim = Math.floor(2 ** 32 / m) * m; let x; do { crypto.getRandomValues(b); x = b[0] } while (x >= lim); return x % m }
  for (let i = deck.length - 1; i > 0; i--) { const j = rnd(i + 1); [deck[i], deck[j]] = [deck[j], deck[i]] }
  return deck.slice(0, n).map(card => ({ card, reversed: rnd(2) === 1 }))
}
