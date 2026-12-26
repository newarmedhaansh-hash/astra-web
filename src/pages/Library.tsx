import { useState } from 'react'
import { LIBRARY } from '../lib/library'
import { useStore, update } from '../lib/store'
export default function Library() {
  const st = useStore(); const [q, setQ] = useState(''); const [cat, setCat] = useState('All')
  const cats = ['All', ...Array.from(new Set(LIBRARY.map(a => a.cat)))]
  const list = LIBRARY.filter(a => (cat === 'All' || a.cat === cat) && (a.title + a.body).toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="page"><h1>Astrology library</h1><p className="muted">A starter set of concept notes. The full library is a roadmap item.</p>
      <div className="row"><input style={{ maxWidth: 320 }} placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} /><div className="seg">{cats.map(c => <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>)}</div></div>
      <div className="grid g2" style={{ marginTop: 16 }}>{list.map(a => { const b = st.bookmarks.includes(a.id); return <div className="panel" key={a.id} id={a.id}><span className="pill">{a.cat}</span><h3>{a.title}</h3><p>{a.body}</p>
        <button className="btn ghost" onClick={() => update(s => ({ ...s, bookmarks: b ? s.bookmarks.filter(x => x !== a.id) : [...s.bookmarks, a.id] }))}>{b ? '★ Bookmarked' : '☆ Bookmark'}</button></div> })}</div></div>
  )
}
