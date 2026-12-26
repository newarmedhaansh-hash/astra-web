import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore, update } from '../lib/store'
import { notifications, announce } from '../lib/notify'

export default function Bell() {
  const st = useStore(); const nav = useNavigate(); const [open, setOpen] = useState(false); const [tick, setTick] = useState(0)
  useEffect(() => { const t = setInterval(() => setTick(x => x + 1), 15 * 60000); return () => clearInterval(t) }, [])
  const notes = useMemo(() => notifications(st), [st, tick])
  useEffect(() => announce(notes), [notes])
  const dismiss = (id: string) => update(s => ({ ...s, dismissed: [...s.dismissed, id].slice(-200) }))
  return <div style={{ position: 'relative', marginLeft: 'auto' }}>
    <button className="btn ghost" aria-label={`Notifications (${notes.length})`} onClick={() => setOpen(!open)}>🔔{notes.length > 0 && <span className="count">{notes.length}</span>}</button>
    {open && <div className="results notes">{notes.length === 0 && <p className="muted" style={{ padding: 8 }}>Nothing new.</p>}
      {notes.map(n => <div key={n.id} className="row" style={{ flexWrap: 'nowrap', padding: 6 }}><a href={'#' + n.to} style={{ flex: 1 }} onClick={e => { e.preventDefault(); nav(n.to); dismiss(n.id); setOpen(false) }}>{n.text}</a><button className="btn ghost" aria-label="Dismiss" onClick={() => dismiss(n.id)}>×</button></div>)}
      <a href="#/settings" onClick={() => setOpen(false)}>Choose notifications</a></div>}
  </div>
}
