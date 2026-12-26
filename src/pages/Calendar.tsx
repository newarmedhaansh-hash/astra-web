import { useEffect, useState } from 'react'
import { eventsBetween, CosmicEvent } from '../lib/events'
import { fmtDate } from '../components/ui'

const TYPES = { moon: 'Moon phases', eclipse: 'Eclipses', retrograde: 'Stations', ingress: 'Ingresses' } as const
export default function Calendar() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7)); const [ev, setEv] = useState<CosmicEvent[] | null>(null)
  const [on, setOn] = useState<Record<string, boolean>>({ moon: true, eclipse: true, retrograde: true, ingress: true })
  useEffect(() => { setEv(null); const t = setTimeout(() => { const [y, m] = month.split('-').map(Number); setEv(eventsBetween(new Date(Date.UTC(y, m - 1, 1)), new Date(Date.UTC(y, m, 1)))) }, 30); return () => clearTimeout(t) }, [month])
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  return (
    <div className="page"><h1>Cosmic calendar</h1><p className="muted">Computed from the ephemeris. Times shown in your time zone ({zone}); ingresses use the tropical zodiac. Saved events and reminders are not available yet.</p>
      <div className="panel row"><input type="month" style={{ width: 'auto' }} value={month} onChange={e => e.target.value && setMonth(e.target.value)} />
        {Object.entries(TYPES).map(([k, l]) => <label key={k} style={{ margin: 0, display: 'flex', gap: 6 }}><input type="checkbox" style={{ width: 'auto' }} checked={on[k]} onChange={e => setOn({ ...on, [k]: e.target.checked })} />{l}</label>)}</div>
      {!ev ? <div className="panel"><div className="skel" /><div className="skel" /><div className="skel" /></div> :
        <div className="panel">{ev.filter(e => on[e.type]).map(e => <p key={e.id}><span className="pill">{TYPES[e.type]}</span> <b>{e.title}</b> · {fmtDate(e.date)}<br /><small className="muted">{e.detail}</small></p>)}
          {!ev.filter(e => on[e.type]).length && <p className="muted">No events for the selected filters.</p>}</div>}</div>
  )
}
