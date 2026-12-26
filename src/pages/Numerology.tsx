import { useState } from 'react'
import { useStore, activeProfile, saveReading, update } from '../lib/store'
import { lifePath, expression, soulUrge, personality, birthdayNumber, personalYear, personalMonth, chaldean, NUMBER_MEANINGS, NUMBER_THEMES, Reduction } from '../lib/numerology'
import { Disclaimer } from '../components/ui'
import { AIWrite } from '../components/AI'

export default function Numerology() {
  const st = useStore(); const p = activeProfile(st)
  const [name, setName] = useState(p?.name ?? ''); const [date, setDate] = useState(p ? `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}` : '')
  const [system, setSystem] = useState<'pythagorean' | 'chaldean'>('pythagorean')
  const m = date.match(/^(\d{4})-(\d{2})-(\d{2})$/); const now = new Date()
  const rows: [string, Reduction, string][] = []
  if (system === 'pythagorean') {
    if (m) { const [y, mo, d] = [+m[1], +m[2], +m[3]]
      rows.push(['Life Path', lifePath(y, mo, d), 'Reduce month, day and year separately, add them, then reduce (keeping 11/22/33).'], ['Birthday', birthdayNumber(d), 'Day of month, reduced.'],
        ['Personal Year ' + now.getFullYear(), personalYear(mo, d, now.getFullYear()), 'Reduced birth month + reduced birth day + reduced current year.'], ['Personal Month', personalMonth(mo, d, now.getFullYear(), now.getMonth() + 1), 'Personal Year + current month, reduced.']) }
    if (name.trim()) rows.push(['Expression (Destiny)', expression(name), 'All letters, A=1…I=9, J=1… , summed and reduced.'], ['Soul Urge', soulUrge(name), 'Vowels A E I O U only (Y is not counted as a vowel).'], ['Personality', personality(name), 'Consonants only.'])
  } else if (name.trim()) { const c = chaldean(name); rows.push(['Chaldean Name Number', c.reduced, `Chaldean letter values; compound total ${c.compound}.`]) }
  const text = rows.map(([t, r]) => `${t}: ${r.value} (${NUMBER_MEANINGS[r.value].title}) — ${NUMBER_MEANINGS[r.value].theme}`).join('\n')
  const saved = st.saved.filter(s => s.kind === 'Numerology')
  return (
    <div className="page"><h1>Numerology</h1><p className="muted">Choose a tradition; the two use different letter tables and are never mixed. Name numbers use the name exactly as typed (usually your birth name).</p>
      <div className="seg">{(['pythagorean', 'chaldean'] as const).map(s => <button key={s} className={system === s ? 'on' : ''} onClick={() => setSystem(s)}>{s[0].toUpperCase() + s.slice(1)}</button>)}</div>
      <div className="panel grid g2" style={{ marginTop: 12 }}><div><label>Full name (optional)</label><input value={name} onChange={e => setName(e.target.value)} /></div>{system === 'pythagorean' && <div><label>Date of birth</label><input type="date" value={date} onChange={e => setDate(e.target.value)} /></div>}</div>
      <div className="grid g2">{rows.map(([t, r, how]) => { const mean = NUMBER_MEANINGS[r.value], th = NUMBER_THEMES[r.value]; return <div className="panel" key={t}><small className="muted">{t}</small><div className="big">{r.value}{r.master ? ' ★' : ''} — {mean.title}</div>
        <p className="faint">Calculation: {r.steps.join(' → ')}. {how}</p><p>{mean.theme}</p><p><b>Strengths:</b> {mean.strengths}<br /><b>Challenges:</b> {mean.challenges}<br /><b>Relationships:</b> {th.relationships}<br /><b>Career:</b> {th.career}<br /><b>Growth:</b> {th.growth}</p></div> })}</div>
      {!rows.length && <p className="muted">{system === 'chaldean' ? 'Enter a name to begin.' : 'Enter a date of birth or a name to begin.'}</p>}
      {rows.length > 0 && <div className="panel"><button className="btn" onClick={() => saveReading('Numerology', `${system} report · ${name || date}`, text)}>Save report</button>
        <AIWrite label="Summarise with AI" title="Numerology summary" context={`NUMEROLOGY (${system}):\n${text}`} task="Summarise how these numbers fit together in under 180 words, using only the data." /></div>}
      {saved.length > 0 && <div className="panel"><h3>Saved reports</h3>{saved.map(s => <details key={s.id}><summary>{s.title}</summary><p style={{ whiteSpace: 'pre-wrap' }}>{s.text}</p><button className="btn ghost" onClick={() => update(x => ({ ...x, saved: x.saved.filter(y => y.id !== s.id) }))}>Delete</button></details>)}</div>}
      <Disclaimer /></div>
  )
}
