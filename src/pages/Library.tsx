import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { LIBRARY, Article } from '../lib/library'
import { useStore, update } from '../lib/store'
import { reduce } from '../lib/numerology'
import { findAspects } from '../lib/astro/charts'
import { cardByName } from '../lib/tarot'
import { TarotArt } from '../components/TarotArt'

export default function Library() {
  const st = useStore(); const [params, setParams] = useSearchParams(); const openId = params.get('a')
  const [q, setQ] = useState(''); const [cat, setCat] = useState('All'); const [level, setLevel] = useState('All'); const [marked, setMarked] = useState(false); const [limit, setLimit] = useState(30)
  const cats = ['All', ...Array.from(new Set(LIBRARY.map(a => a.cat)))]
  const list = LIBRARY.filter(a => (cat === 'All' || a.cat === cat) && (level === 'All' || a.level === level) && (!marked || st.bookmarks.includes(a.id)) && (a.title + a.topic + a.body).toLowerCase().includes(q.toLowerCase()))
  const open = LIBRARY.find(a => a.id === openId)
  const done = st.learned.filter(id => LIBRARY.some(a => a.id === id)).length
  const toggle = (key: 'bookmarks' | 'learned', id: string) => update(s => ({ ...s, [key]: s[key].includes(id) ? s[key].filter(x => x !== id) : [...s[key], id] }))
  const card = (a: Article) => <button key={a.id} className="panel card-link lib" onClick={() => { setParams({ a: a.id }); window.scrollTo(0, 0) }}><span className="pill">{a.cat} · {a.topic}</span>{st.learned.includes(a.id) && <span className="pill ok">read</span>}<h3>{a.title}</h3><p className="muted">{a.body.slice(0, 90)}…</p></button>
  return (
    <div className="page"><h1>Astrology library</h1><p className="muted">{LIBRARY.length} short articles. Progress: {done} read.</p><progress value={done} max={LIBRARY.length} style={{ width: '100%' }} />
      {open && <div className="panel"><div className="row" style={{ justifyContent: 'space-between' }}><span className="pill">{open.cat} · {open.topic} · {open.level}</span><button className="btn ghost" onClick={() => setParams({})}>Close</button></div>
        <h2>{open.title}</h2>{open.cat === 'Tarot' && ['Major Arcana', 'Wands', 'Cups', 'Swords', 'Pentacles'].includes(open.topic) && <div style={{ width: 130 }}><TarotArt card={cardByName(open.title)} /></div>}<p>{open.body}</p>
        {open.topic === 'Aspects' && <AspectDemo />}{open.cat === 'Numerology' && <ReduceDemo />}
        <div className="row">{open.related.map(r => LIBRARY.find(a => a.id === r)).concat(LIBRARY.filter(a => a.cat === open.cat && a.topic === open.topic && a.id !== open.id).slice(0, 4)).map(a => a && <button key={a.id} className="btn ghost" onClick={() => setParams({ a: a.id })}>{a.title}</button>)}</div>
        <div className="row" style={{ marginTop: 10 }}><button className="btn" onClick={() => toggle('learned', open.id)}>{st.learned.includes(open.id) ? '✓ Read (undo)' : 'Mark as read'}</button><button className="btn ghost" onClick={() => toggle('bookmarks', open.id)}>{st.bookmarks.includes(open.id) ? '★ Bookmarked' : '☆ Bookmark'}</button></div></div>}
      <div className="row" style={{ marginTop: 12 }}><input style={{ maxWidth: 320 }} placeholder="Search…" value={q} onChange={e => { setQ(e.target.value); setLimit(30) }} /><div className="seg" style={{ flexWrap: 'wrap' }}>{cats.map(c => <button key={c} className={cat === c ? 'on' : ''} onClick={() => { setCat(c); setLimit(30) }}>{c}</button>)}</div>
        <select style={{ width: 'auto' }} value={level} onChange={e => setLevel(e.target.value)}><option value="All">All levels</option><option>Beginner</option><option>Advanced</option></select>
        <label style={{ margin: 0, display: 'flex', gap: 6 }}><input type="checkbox" style={{ width: 'auto' }} checked={marked} onChange={e => setMarked(e.target.checked)} />Bookmarks</label></div>
      <div className="grid g3" style={{ marginTop: 16 }}>{list.slice(0, limit).map(card)}</div>
      {list.length > limit && <p><button className="btn ghost" onClick={() => setLimit(limit + 30)}>Show more ({list.length - limit})</button></p>}
      {!list.length && <p className="muted">Nothing matches.</p>}</div>
  )
}
function AspectDemo() {
  const [d, setD] = useState(92); const a = findAspects([{ id: 'a', lon: 0 }, { id: 'b', lon: d }])[0]
  return <div className="notice"><label>Try it: separation {d}°</label><input type="range" min={0} max={180} value={d} onChange={e => setD(+e.target.value)} /><b>{a ? `${a.name} (orb ${a.orb}°)` : 'No major aspect'}</b></div>
}
function ReduceDemo() {
  const [n, setN] = useState('1987'); const sum = n.replace(/\D/g, '').split('').reduce((a, c) => a + +c, 0)
  return <div className="notice"><label>Try it: type a number</label><input value={n} onChange={e => setN(e.target.value.slice(0, 12))} /><b>{sum ? [...new Set([sum, ...reduce(sum).steps])].join(' → ') : '—'}</b></div>
}
