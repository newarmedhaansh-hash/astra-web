import { useState } from 'react'
import { SPREADS, draw } from '../lib/tarot'
import { useStore, update, uid } from '../lib/store'
import { Disclaimer, Setup } from '../components/ui'

type Drawn = ReturnType<typeof draw>
export default function Tarot() {
  const st = useStore(); const [spread, setSpread] = useState('three'); const [q, setQ] = useState(''); const [cards, setCards] = useState<Drawn>([]); const [flipped, setFlipped] = useState<boolean[]>([]); const [saved, setSaved] = useState(false)
  const pos = SPREADS[spread].positions
  function shuffle() { setCards(draw(pos.length)); setFlipped(pos.map(() => false)); setSaved(false) }
  const all = flipped.length > 0 && flipped.every(Boolean)
  return (
    <div className="page"><h1>Tarot</h1>
      <div className="notice">Tarot is a symbolic reflection tool. Cards are drawn at random and do not predict the future.</div>
      <div className="panel"><div className="row"><select style={{ width: 'auto' }} value={spread} onChange={e => { setSpread(e.target.value); setCards([]) }}>{Object.entries(SPREADS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}</select>
        <input style={{ flex: 1, minWidth: 200 }} placeholder="Your question or theme (optional)" value={q} onChange={e => setQ(e.target.value)} /><button className="btn" onClick={shuffle}>{cards.length ? 'Reshuffle & redraw' : 'Shuffle & draw'}</button></div></div>
      {cards.length > 0 && <div className="panel"><div className="row" style={{ gap: 20, alignItems: 'flex-start' }}>{cards.map((c, i) => <div key={i} style={{ textAlign: 'center' }}><small className="muted">{pos[i]}</small>
        <button className={`tarot ${flipped[i] ? 'flip' : ''} ${c.reversed ? 'rev' : ''}`} aria-label={flipped[i] ? c.card.name : 'Reveal card ' + (i + 1)} onClick={() => setFlipped(f => f.map((x, j) => j === i ? true : x))}>
          <div className="in"><div className="b">✦</div><div className="f"><small>{c.card.suit}</small><span className="nm">{c.card.name}</span><small>{c.reversed ? 'Reversed' : 'Upright'}</small></div></div></button></div>)}</div>
        <p><button className="btn ghost" onClick={() => setFlipped(cards.map(() => true))}>Reveal all</button></p></div>}
      {all && <div className="panel"><h3>Reading</h3>{cards.map((c, i) => <p key={i}><b>{pos[i]} — {c.card.name}{c.reversed ? ' (reversed)' : ''}</b><br />{c.reversed ? c.card.reversed : c.card.upright}<br /><small className="muted">As "{pos[i]}", consider how this theme shows up in that part of your situation. Reflection: what in this card feels true, and what doesn't?</small></p>)}
        <p><button className="btn" disabled={saved} onClick={() => { update(s => ({ ...s, tarot: [{ id: uid(), date: new Date().toISOString(), spread: SPREADS[spread].label, question: q, cards: cards.map((c, i) => ({ name: c.card.name, reversed: c.reversed, position: pos[i] })) }, ...s.tarot] })); setSaved(true) }}>{saved ? 'Saved' : 'Save reading'}</button></p>
        <Setup title="AI interpretation of the whole spread" env={['LLM_API_KEY=…']}><p>Card meanings above are fixed traditional texts. An LLM could weave them into a narrative once configured.</p></Setup></div>}
      <div className="panel"><h3>Saved readings</h3>{st.tarot.length === 0 && <p className="muted">None yet.</p>}{st.tarot.map(t => <p key={t.id}><b>{t.spread}</b> · {new Date(t.date).toLocaleDateString()} {t.question && `· “${t.question}”`}<br /><small className="muted">{t.cards.map(c => `${c.position}: ${c.name}${c.reversed ? ' ℞' : ''}`).join(' · ')}</small> <button className="btn ghost" onClick={() => update(s => ({ ...s, tarot: s.tarot.filter(x => x.id !== t.id) }))}>Delete</button></p>)}</div>
      <Disclaimer /></div>
  )
}
