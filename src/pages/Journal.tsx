import { useMemo, useState } from 'react'
import { useStore, update, uid, activeProfile } from '../lib/store'
import { westernChart, transitAspects } from '../lib/astro/charts'
import { download } from '../lib/download'

const MOODS = ['😌 calm', '😊 happy', '😔 low', '😤 tense', '🤔 reflective']
const TAGS = ['reflection', 'daily', 'event', 'tarot', 'transit', 'chart note']
const PROMPTS = ['What gave me energy today?', 'What did I avoid, and why?', 'Where did I feel most like myself?', 'What would I like to release?', 'Who did I feel grateful for?', 'What is one small step for tomorrow?', 'What surprised me?']
export default function Journal() {
  const st = useStore(); const p = activeProfile(st)
  const [text, setText] = useState(''); const [mood, setMood] = useState(MOODS[0]); const [tag, setTag] = useState('reflection'); const [attach, setAttach] = useState(''); const [editing, setEditing] = useState('')
  const [q, setQ] = useState(''); const [ft, setFt] = useState(''); const [from, setFrom] = useState(''); const [to, setTo] = useState('')
  const transits = useMemo(() => p ? transitAspects(westernChart(p), new Date()).slice(0, 6).map(t => `${t.transit} ${t.name.toLowerCase()} natal ${t.natal}`) : [], [p])
  const list = st.journal.filter(j => { const d = new Date(j.date).toLocaleDateString('en-CA'); return (!q || (j.text + j.mood + (j.attach ?? '')).toLowerCase().includes(q.toLowerCase())) && (!ft || j.tag === ft) && (!from || d >= from) && (!to || d <= to) })
  const reset = () => { setText(''); setAttach(''); setEditing(''); setTag('reflection') }
  function save() {
    const entry = { mood, tag, text: text.trim(), attach: attach || undefined }
    update(s => ({ ...s, journal: editing ? s.journal.map(j => j.id === editing ? { ...j, ...entry } : j) : [{ id: uid(), date: new Date().toISOString(), ...entry }, ...s.journal] }))
    reset()
  }
  const prompt = PROMPTS[Math.floor(Date.now() / 86400000) % PROMPTS.length]
  return (
    <div className="page"><h1>Cosmic journal</h1><p className="muted">Private and stored only on this device. It is never used for AI training, and the AI does not read it.</p>
      <div className="panel"><p className="muted">Today's prompt: {prompt}</p><textarea rows={4} value={text} onChange={e => setText(e.target.value)} placeholder="What stood out today?" /><div className="row" style={{ marginTop: 8 }}>
        <select style={{ width: 'auto' }} aria-label="Mood" value={mood} onChange={e => setMood(e.target.value)}>{MOODS.map(m => <option key={m}>{m}</option>)}</select>
        <select style={{ width: 'auto' }} aria-label="Category" value={tag} onChange={e => setTag(e.target.value)}>{TAGS.map(m => <option key={m}>{m}</option>)}</select>
        <select style={{ width: 'auto', maxWidth: '100%' }} aria-label="Attach" value={attach} onChange={e => setAttach(e.target.value)}><option value="">Attach nothing</option>{attach && <option value={attach}>{attach.slice(0, 50)}</option>}{transits.filter(t => t !== attach).map(t => <option key={t} value={t}>Transit: {t}</option>)}{st.tarot.slice(0, 5).map(t => { const v = `${t.spread}: ${t.cards.map(c => c.name).join(', ')}`; return v !== attach && <option key={t.id} value={v}>Tarot: {v.slice(0, 50)}</option> })}</select>
        <button className="btn" disabled={!text.trim()} onClick={save}>{editing ? 'Update' : 'Save'}</button>{editing && <button className="btn ghost" onClick={reset}>Cancel</button>}</div></div>
      <div className="row"><input style={{ maxWidth: 240 }} placeholder="Search entries…" value={q} onChange={e => setQ(e.target.value)} />
        <select style={{ width: 'auto' }} value={ft} onChange={e => setFt(e.target.value)}><option value="">All categories</option>{TAGS.map(m => <option key={m}>{m}</option>)}</select>
        <label style={{ margin: 0 }}>From</label><input type="date" style={{ width: 'auto' }} value={from} onChange={e => setFrom(e.target.value)} /><label style={{ margin: 0 }}>To</label><input type="date" style={{ width: 'auto' }} value={to} onChange={e => setTo(e.target.value)} />
        <button className="btn ghost" disabled={!list.length} onClick={() => download('astra-journal.txt', list.map(j => `${new Date(j.date).toLocaleString()} [${j.tag}] ${j.mood}\n${j.text}${j.attach ? '\nAttached: ' + j.attach : ''}`).join('\n\n'))}>Export</button></div>
      {list.length === 0 && <p className="muted">No entries to show.</p>}
      {list.map(j => <div className="panel" key={j.id}><small className="muted">{new Date(j.date).toLocaleString()} {j.mood} <span className="pill">{j.tag}</span></small><p style={{ whiteSpace: 'pre-wrap' }}>{j.text}</p>{j.attach && <p className="faint">Attached: {j.attach}</p>}
        <button className="btn ghost" onClick={() => { setEditing(j.id); setText(j.text); setMood(j.mood || MOODS[0]); setTag(j.tag); setAttach(j.attach ?? ''); window.scrollTo(0, 0) }}>Edit</button>{' '}<button className="btn ghost" onClick={() => confirm('Delete this entry?') && update(s => ({ ...s, journal: s.journal.filter(x => x.id !== j.id) }))}>Delete</button></div>)}</div>
  )
}
