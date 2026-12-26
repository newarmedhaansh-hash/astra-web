import { Link } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { useStore, activeProfile, update, uid } from '../lib/store'
import { westernChart, vedicChart, currentDasha, transitAspects } from '../lib/astro/charts'
import { aspectText, HOUSE_THEME, ordinal } from '../lib/interp'
import { SIGNS, VEDIC_SIGNS, tropicalLongitude, signIndex, isRetrograde, BodyId, GLYPH, fmtDeg } from '../lib/astro/core'
import { eventsBetween, moonPhaseName } from '../lib/events'
import { NeedProfile, fmtDate } from '../components/ui'

const QUICK = [['/chart', '☉', 'Explore my birth chart'], ['/horoscope', '✦', 'Today\'s transits'], ['/tarot', '🂠', 'Start a tarot reading'], ['/numerology', '∞', 'Explore numerology'], ['/compatibility', '♡', 'Check compatibility'], ['/ai', '✧', 'Ask the AI astrologer'], ['/palm', '✋', 'Palm reading']]
export default function Home() {
  const st = useStore(); const p = activeProfile(st); const now = useMemo(() => new Date(), [])
  const w = useMemo(() => p ? westernChart(p, st.prefs.houseSystem) : null, [p, st.prefs.houseSystem])
  const v = useMemo(() => p ? vedicChart(p, st.prefs.ayanamsa) : null, [p, st.prefs.ayanamsa])
  const events = useMemo(() => eventsBetween(now, new Date(now.getTime() + 21 * 86400000)).slice(0, 5), [now])
  const moon = moonPhaseName(now); const [txt, setTxt] = useState('')
  const planets = (['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn'] as BodyId[]).map(id => ({ id, lon: tropicalLongitude(id, now), r: isRetrograde(id, now) }))
  if (!p || !w || !v) return <div className="page"><h1>ASTRA</h1><p className="muted">Your Personal Cosmic Guide.</p><NeedProfile /></div>
  const cur = currentDasha(v.dasha, now)
  const transits = transitAspects(w, now).slice(0, 3)
  const season = SIGNS[signIndex(tropicalLongitude('Sun', now))]
  const moonHouse = ((signIndex(tropicalLongitude('Moon', now)) - signIndex(w.asc ?? w.planets[0].lon) + 12) % 12) + 1
  const hr = now.getHours(); const greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening'
  return (
    <div className="page">
      <h1>{greet}, {p.label}</h1>
      <p className="muted">{now.toLocaleDateString(undefined, { dateStyle: 'full' })}</p>
      <div className="grid g3">
        <div className="panel"><small className="muted">Sun sign (Western)</small><div className="big">{SIGN_G(w.planets[0].sign)} {SIGNS[w.planets[0].sign]}</div></div>
        <div className="panel"><small className="muted">Moon sign (Western · Vedic Rashi)</small><div className="big">{SIGNS[w.planets[1].sign]} · {VEDIC_SIGNS[v.moonSign]}</div></div>
        <div className="panel"><small className="muted">Rising (Western · Lagna)</small><div className="big">{w.asc !== undefined ? `${SIGNS[Math.floor(w.asc / 30)]} · ${VEDIC_SIGNS[v.lagnaSign!]}` : 'Needs birth time'}</div></div>
      </div>
      <div className="grid g2">
        <div className="panel"><h3>Today's sky</h3><p>{season} season · {moon.name} · {(moon.illumination * 100).toFixed(0)}% illuminated</p>
          <p className="muted">The Moon is passing through your {ordinal(moonHouse)} house today, turning attention to {HOUSE_THEME[moonHouse - 1]}.</p>
          <table><tbody>{planets.map(x => <tr key={x.id}><td>{GLYPH[x.id]} {x.id}</td><td>{fmtDeg(x.lon)} {SIGNS[signIndex(x.lon)]}</td><td>{x.r ? <span className="pill warn">℞ retrograde</span> : ''}</td></tr>)}</tbody></table></div>
        <div className="panel"><h3>Current Dasha</h3>{cur ? <p><b>{cur.md.lord}</b> → <b>{cur.ad?.lord}</b> → {cur.pd?.lord}</p> : <p className="muted">Outside the 120-year computed range.</p>}
          <Link to="/horoscope">See today's transits to your chart →</Link>
          <h3 style={{ marginTop: 16 }}>Major transits to your chart</h3>{transits.length === 0 && <p className="muted">No tight transits today.</p>}{transits.map((t, i) => <p key={i} style={{ margin: '2px 0' }}><b>{t.transit} {t.name.toLowerCase()} {t.natal}</b> <small className="muted">{aspectText(t.transit, t.natal, t.name)}</small></p>)}
          <h3 style={{ marginTop: 16 }}>Reflection</h3><p className="muted">What would I like to notice today about {HOUSE_THEME[moonHouse - 1]}?</p></div>
      </div>
      <div className="grid g3">{QUICK.map(([to, ic, t]) => <Link key={to} to={to} className="panel card-link"><div className="big">{ic}</div>{t}</Link>)}</div>
      {st.saved.length > 0 && <div className="panel"><h3>Favourites &amp; saved reports</h3>{st.saved.slice(0, 5).map(r => <details key={r.id}><summary><span className="pill">{r.kind}</span> {r.title}</summary><p style={{ whiteSpace: 'pre-wrap' }}>{r.text}</p><button className="btn ghost" onClick={() => update(s => ({ ...s, saved: s.saved.filter(x => x.id !== r.id) }))}>Delete</button></details>)}</div>}
      <div className="grid g2">
        <div className="panel"><h3>Upcoming events</h3>{events.map(e => <p key={e.id}><b>{e.title}</b><br /><small className="muted">{fmtDate(e.date)}</small></p>)}<Link to="/calendar">Full calendar →</Link></div>
        <div className="panel"><h3>Quick journal</h3><textarea rows={4} value={txt} onChange={e => setTxt(e.target.value)} placeholder="A line about today…" />
          <p><button className="btn" disabled={!txt.trim()} onClick={() => { update(s => ({ ...s, journal: [{ id: uid(), date: new Date().toISOString(), mood: '', text: txt.trim(), tag: 'daily' }, ...s.journal] })); setTxt('') }}>Save entry</button></p></div>
      </div>
    </div>
  )
}
const SIGN_G = (i: number) => '♈♉♊♋♌♍♎♏♐♑♒♓'[i]
