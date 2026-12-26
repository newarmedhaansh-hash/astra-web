import { useState } from 'react'
import { useStore, activeProfile } from '../lib/store'
import { lifePath, expression, soulUrge, personality, birthdayNumber, personalYear, personalMonth, NUMBER_MEANINGS, Reduction } from '../lib/numerology'
import { Disclaimer } from '../components/ui'

export default function Numerology() {
  const p = activeProfile(useStore()); const [name, setName] = useState(p?.name ?? ''); const [date, setDate] = useState(p ? `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}` : '')
  const m = date.match(/^(\d{4})-(\d{2})-(\d{2})$/); const now = new Date()
  const rows: [string, Reduction, string][] = []
  if (m) { const [y, mo, d] = [+m[1], +m[2], +m[3]]
    rows.push(['Life Path', lifePath(y, mo, d), 'Reduce month, day and year separately, add them, then reduce (keeping 11/22/33).'], ['Birthday', birthdayNumber(d), 'Day of month, reduced.'],
      ['Personal Year ' + now.getFullYear(), personalYear(mo, d, now.getFullYear()), 'Reduced birth month + reduced birth day + reduced current year.'], ['Personal Month', personalMonth(mo, d, now.getFullYear(), now.getMonth() + 1), 'Personal Year + current month, reduced.']) }
  if (name.trim()) rows.push(['Expression (Destiny)', expression(name), 'All letters, A=1…I=9, J=1… (Pythagorean), summed and reduced.'], ['Soul Urge', soulUrge(name), 'Vowels A E I O U only (Y is not counted as a vowel).'], ['Personality', personality(name), 'Consonants only.'])
  return (
    <div className="page"><h1>Numerology</h1><p className="muted">Pythagorean system. Master numbers 11, 22 and 33 are preserved. Name numbers use the name exactly as typed (usually your birth name).</p>
      <div className="panel grid g2"><div><label>Full name (optional)</label><input value={name} onChange={e => setName(e.target.value)} /></div><div><label>Date of birth</label><input type="date" value={date} onChange={e => setDate(e.target.value)} /></div></div>
      <div className="grid g2">{rows.map(([t, r, how]) => { const mean = NUMBER_MEANINGS[r.value]; return <div className="panel" key={t}><small className="muted">{t}</small><div className="big">{r.value}{r.master ? ' ★' : ''} — {mean.title}</div>
        <p className="faint">Calculation: {r.steps.join(' → ')}. {how}</p><p>{mean.theme}</p><p><b>Strengths:</b> {mean.strengths}<br /><b>Challenges:</b> {mean.challenges}</p></div> })}</div>
      {!rows.length && <p className="muted">Enter a date of birth to begin.</p>}<Disclaimer /></div>
  )
}
