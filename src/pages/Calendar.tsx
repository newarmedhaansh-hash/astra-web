import { useEffect, useMemo, useState } from 'react'
import { eventsBetween, eventDetails, icsFor, CosmicEvent, EventType } from '../lib/events'
import { useStore, activeProfile, update } from '../lib/store'
import { westernChart, vedicChart } from '../lib/astro/charts'
import { fmtDate, Disclaimer } from '../components/ui'
import { download } from '../lib/download'

const TYPES: Record<EventType, string> = { moon: 'Moon phases', eclipse: 'Eclipses', retrograde: 'Stations', ingress: 'Ingresses', conjunction: 'Conjunctions', vedic: 'Vedic' }
const ICON: Record<EventType, string> = { moon: '☾', eclipse: '◐', retrograde: '℞', ingress: '→', conjunction: '☌', vedic: 'ॐ' }
const DAY = 86400000
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`

export default function Calendar() {
  const st = useStore(); const p = activeProfile(st)
  const [view, setView] = useState<'month' | 'week' | 'list' | 'saved'>('month'); const [anchor, setAnchor] = useState(() => new Date()); const [ev, setEv] = useState<CosmicEvent[] | null>(null)
  const [on, setOn] = useState<Record<string, boolean>>(Object.fromEntries(Object.keys(TYPES).map(k => [k, true]))); const [sel, setSel] = useState<CosmicEvent | null>(null)
  const natal = useMemo(() => p ? { western: westernChart(p, st.prefs.houseSystem), vedic: vedicChart(p, st.prefs.ayanamsa) } : undefined, [p, st.prefs.houseSystem, st.prefs.ayanamsa])
  const [from, to] = useMemo(() => {
    if (view === 'week') { const s = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - anchor.getDay()); return [s, new Date(s.getFullYear(), s.getMonth(), s.getDate() + 7)] }
    return [new Date(anchor.getFullYear(), anchor.getMonth(), 1), new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1)]
  }, [view, anchor])
  useEffect(() => { setEv(null); const t = setTimeout(() => setEv(eventsBetween(from, to, st.prefs.ayanamsa)), 30); return () => clearTimeout(t) }, [from, to, st.prefs.ayanamsa])
  const shown = (ev ?? []).filter(e => on[e.type])
  const move = (n: number) => setAnchor(view === 'week' ? new Date(anchor.getTime() + n * 7 * DAY) : new Date(anchor.getFullYear(), anchor.getMonth() + n, 1))
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const cells: (Date | null)[] = view === 'week' ? Array.from({ length: 7 }, (_, i) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + i))
    : [...Array(from.getDay()).fill(null), ...Array.from({ length: new Date(from.getFullYear(), from.getMonth() + 1, 0).getDate() }, (_, i) => new Date(from.getFullYear(), from.getMonth(), i + 1))]
  const saved = st.events.map(e => e.id)
  const d = sel ? eventDetails(sel, natal) : null
  const row = (e: CosmicEvent) => <button key={e.id} className="event-row" onClick={() => setSel(e)}><span className="pill">{ICON[e.type]} {TYPES[e.type]}</span> <b>{e.title}</b> · {fmtDate(e.date)}</button>
  return (
    <div className="page"><h1>Cosmic calendar</h1><p className="muted">Computed from the ephemeris, shown in your time zone ({zone}). Select an event for details and reminders.</p>
      <div className="panel"><div className="row"><div className="seg">{(['month', 'week', 'list', 'saved'] as const).map(x => <button key={x} className={view === x ? 'on' : ''} onClick={() => setView(x)}>{x[0].toUpperCase() + x.slice(1)}</button>)}</div>
        {view !== 'saved' && <><button className="btn ghost" aria-label="Previous" onClick={() => move(-1)}>‹</button><b>{view === 'week' ? `${from.toLocaleDateString()} – ${new Date(to.getTime() - 1).toLocaleDateString()}` : from.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</b><button className="btn ghost" aria-label="Next" onClick={() => move(1)}>›</button></>}</div>
        <div className="row" style={{ marginTop: 8 }}>{Object.entries(TYPES).map(([k, l]) => <label key={k} style={{ margin: 0, display: 'flex', gap: 6 }}><input type="checkbox" style={{ width: 'auto' }} checked={on[k]} onChange={e => setOn({ ...on, [k]: e.target.checked })} />{l}</label>)}</div></div>
      {sel && d && <div className="panel"><div className="row" style={{ justifyContent: 'space-between' }}><h2>{sel.title}</h2><button className="btn ghost" onClick={() => setSel(null)}>Close</button></div>
        <p>{fmtDate(sel.date)} ({zone}) · {sel.detail}</p><p className="muted">{d.positions}</p>
        <p><b>General:</b> {d.general}<br /><b>Western:</b> {d.western}<br /><b>Vedic:</b> {d.vedic}</p>
        {d.relevance.length > 0 ? <><b>For your chart</b>{d.relevance.map(r => <p key={r} style={{ margin: 0 }}>{r}</p>)}</> : <p className="faint">Add a birth profile to see how this relates to your chart.</p>}
        <div className="row" style={{ marginTop: 10 }}><button className="btn" onClick={() => update(s => ({ ...s, events: saved.includes(sel.id) ? s.events.filter(x => x.id !== sel.id) : [...s.events, { id: sel.id, title: sel.title, date: sel.date.toISOString(), detail: sel.detail }] }))}>{saved.includes(sel.id) ? '★ Saved (remove)' : '☆ Save event'}</button>
          <button className="btn ghost" onClick={() => download('astra-event.ics', icsFor(sel), 'text/calendar')}>Add reminder to my calendar (.ics)</button></div></div>}
      {view === 'saved' ? <div className="panel">{st.events.length === 0 && <p className="muted">No saved events yet.</p>}{[...st.events].sort((a, b) => a.date.localeCompare(b.date)).map(e => <p key={e.id}><b>{e.title}</b> · {fmtDate(new Date(e.date))} <button className="btn ghost" onClick={() => download('astra-event.ics', icsFor({ ...e, date: new Date(e.date) }), 'text/calendar')}>.ics</button> <button className="btn ghost" onClick={() => update(s => ({ ...s, events: s.events.filter(x => x.id !== e.id) }))}>Remove</button></p>)}</div>
        : !ev ? <div className="panel"><div className="skel" /><div className="skel" /><div className="skel" /></div>
        : view === 'list' ? <div className="panel">{shown.map(row)}{!shown.length && <p className="muted">No events for the selected filters.</p>}</div>
        : <><div className="cal">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(x => <div key={x} className="cal-h">{x}</div>)}
            {cells.map((c, i) => <div key={i} className={'cal-d' + (c && dayKey(c) === dayKey(new Date()) ? ' today' : '') + (c ? '' : ' empty')}>{c && <><small>{c.getDate()}</small>{shown.filter(e => dayKey(e.date) === dayKey(c)).map(e => <button key={e.id} title={e.title} onClick={() => setSel(e)}>{ICON[e.type]} <span>{e.title}</span></button>)}</>}</div>)}</div>
          <div className="panel" style={{ marginTop: 18 }}>{shown.map(row)}</div></>}
      <Disclaimer /></div>
  )
}
