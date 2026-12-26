import { useState } from 'react'
import { useStore, update, uid } from '../lib/store'
const MOODS = ['😌 calm', '😊 happy', '😔 low', '😤 tense', '🤔 reflective']
export default function Journal() {
  const st = useStore(); const [text, setText] = useState(''); const [mood, setMood] = useState(MOODS[0]); const [q, setQ] = useState('')
  const list = st.journal.filter(j => !q || (j.text + j.mood).toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="page"><h1>Cosmic journal</h1><p className="muted">Private and stored only on this device. It is never used for AI training.</p>
      <div className="panel"><textarea rows={4} value={text} onChange={e => setText(e.target.value)} placeholder="What stood out today?" /><div className="row" style={{ marginTop: 8 }}>
        <select style={{ width: 'auto' }} value={mood} onChange={e => setMood(e.target.value)}>{MOODS.map(m => <option key={m}>{m}</option>)}</select>
        <button className="btn" disabled={!text.trim()} onClick={() => { update(s => ({ ...s, journal: [{ id: uid(), date: new Date().toISOString(), mood, text: text.trim(), tag: 'reflection' }, ...s.journal] })); setText('') }}>Save</button></div></div>
      <input placeholder="Search entries…" value={q} onChange={e => setQ(e.target.value)} />
      {list.length === 0 && <p className="muted">No entries yet.</p>}
      {list.map(j => <div className="panel" key={j.id}><small className="muted">{new Date(j.date).toLocaleString()} {j.mood}</small><p style={{ whiteSpace: 'pre-wrap' }}>{j.text}</p><button className="btn ghost" onClick={() => update(s => ({ ...s, journal: s.journal.filter(x => x.id !== j.id) }))}>Delete</button></div>)}</div>
  )
}
