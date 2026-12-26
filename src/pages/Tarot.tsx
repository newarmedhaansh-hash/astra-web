import { useState } from 'react'
import { SPREADS, draw, symbolism, positionText, cardByName } from '../lib/tarot'
import { useStore, update, uid, SavedTarot } from '../lib/store'
import { Disclaimer } from '../components/ui'
import { TarotArt } from '../components/TarotArt'
import { AIWrite } from '../components/AI'

type Drawn = ReturnType<typeof draw>
const describe = (question: string, spread: string, cards: SavedTarot['cards']) => `TAROT SPREAD: ${spread}${question ? `; question: ${question}` : ''}\n` + cards.map(c => { const k = cardByName(c.name); return `${c.position}: ${c.name}${c.reversed ? ' (reversed)' : ''} — ${c.reversed ? k.reversed : k.upright} Symbol: ${symbolism(k)}` }).join('\n')
const TASK = 'Explain the symbolic meaning of this spread position by position and then as a whole, in under 250 words. Do not claim to know the future. End with two reflection questions.'

export default function Tarot() {
  const st = useStore(); const [spread, setSpread] = useState('three'); const [q, setQ] = useState(''); const [cards, setCards] = useState<Drawn>([]); const [flipped, setFlipped] = useState<boolean[]>([]); const [saved, setSaved] = useState(false)
  const [custom, setCustom] = useState('What I need to see\nWhat to let go\nNext step'); const [shuffling, setShuffling] = useState(false); const [run, setRun] = useState(0)
  const pos = spread === 'custom' ? custom.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 10) : SPREADS[spread].positions
  const label = spread === 'custom' ? 'Custom spread' : SPREADS[spread].label
  function shuffle() { if (!pos.length) return; setShuffling(true); setCards([]); setTimeout(() => { setCards(draw(pos.length)); setFlipped(pos.map(() => false)); setSaved(false); setShuffling(false); setRun(r => r + 1) }, 700) }
  const all = flipped.length > 0 && flipped.every(Boolean)
  const drawn = cards.map((c, i) => ({ name: c.card.name, reversed: c.reversed, position: pos[i] ?? `Card ${i + 1}` }))
  return (
    <div className="page"><h1>Tarot</h1>
      <div className="notice">Tarot is a symbolic reflection tool. Cards are drawn at random and do not predict the future.</div>
      <div className="panel"><div className="row"><select style={{ width: 'auto' }} value={spread} onChange={e => { setSpread(e.target.value); setCards([]); setFlipped([]) }}>{Object.entries(SPREADS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}<option value="custom">Custom spread</option></select>
        <input style={{ flex: 1, minWidth: 200 }} placeholder="Your question or theme (optional)" value={q} onChange={e => setQ(e.target.value)} /><button className="btn" disabled={shuffling || !pos.length} onClick={shuffle}>{shuffling ? 'Shuffling…' : cards.length ? 'Reshuffle & redraw' : 'Shuffle & draw'}</button></div>
        {spread === 'custom' && <><label>One position per line (up to 10)</label><textarea rows={4} value={custom} onChange={e => { setCustom(e.target.value); setCards([]); setFlipped([]) }} /></>}</div>
      {cards.length > 0 && <div className="panel"><div className="row" style={{ gap: 20, alignItems: 'flex-start' }}>{cards.map((c, i) => <div key={i} style={{ textAlign: 'center', width: 130 }}><small className="muted">{drawn[i].position}</small>
        <button className={`tarot ${flipped[i] ? 'flip' : ''} ${c.reversed ? 'rev' : ''}`} aria-label={flipped[i] ? c.card.name : 'Reveal card ' + (i + 1)} onClick={() => setFlipped(f => f.map((x, j) => j === i ? true : x))}>
          <div className="in"><div className="b">✦</div><div className="f"><div className="art"><TarotArt card={c.card} /></div><span className="nm">{c.card.name}</span><small>{c.reversed ? 'Reversed' : 'Upright'}</small></div></div></button></div>)}</div>
        <p><button className="btn ghost" onClick={() => setFlipped(cards.map(() => true))}>Reveal all</button></p></div>}
      {all && <div className="panel"><h3>Reading</h3>{cards.map((c, i) => <div key={i} style={{ marginBottom: 12 }}><b>{drawn[i].position} — {c.card.name}{c.reversed ? ' (reversed)' : ''}</b><p style={{ margin: 0 }}>{positionText(drawn[i].position, c.card, c.reversed)}</p><small className="muted">Symbol: {symbolism(c.card)}<br />Upright: {c.card.upright} Reversed: {c.card.reversed}</small></div>)}
        <p><b>Overall:</b> {cards.filter(c => c.card.suit === 'Major').length} of {cards.length} cards are Major Arcana{cards.filter(c => c.card.suit === 'Major').length > cards.length / 2 ? ', which readers take to point at larger themes' : ''}; {cards.filter(c => c.reversed).length} reversed.</p>
        <p className="muted">Reflection: which card do you resist most, and why? What is one small action this suggests to you?</p>
        <button className="btn" disabled={saved} onClick={() => { update(s => ({ ...s, tarot: [{ id: uid(), date: new Date().toISOString(), spread: label, question: q, cards: drawn }, ...s.tarot] })); setSaved(true) }}>{saved ? 'Saved' : 'Save reading'}</button>
        <AIWrite key={run} label="Interpret the whole spread with AI" title={`${label} interpretation`} context={describe(q, label, drawn)} task={TASK} /></div>}
      <div className="panel"><h3>Saved readings</h3>{st.tarot.length === 0 && <p className="muted">None yet.</p>}{st.tarot.map(t => <details key={t.id}><summary>{t.spread} · {new Date(t.date).toLocaleDateString()} {t.question && `· “${t.question}”`}</summary>
        {t.cards.map(c => <p key={c.position} style={{ margin: '4px 0' }}><b>{c.position}:</b> {c.name}{c.reversed ? ' ℞' : ''} — {positionText(c.position, cardByName(c.name), c.reversed)}</p>)}
        <button className="btn ghost" onClick={() => update(s => ({ ...s, journal: [{ id: uid(), date: new Date().toISOString(), mood: '', tag: 'tarot', text: `Reflection on my ${t.spread} reading`, attach: t.cards.map(c => `${c.position}: ${c.name}${c.reversed ? ' (reversed)' : ''}`).join(' · ') }, ...s.journal] }))}>Add to journal</button>{' '}
        <button className="btn ghost" onClick={() => update(s => ({ ...s, tarot: s.tarot.filter(x => x.id !== t.id) }))}>Delete</button></details>)}</div>
      <Disclaimer /></div>
  )
}
