import { useMemo, useState } from 'react'
import { useStore, activeProfile } from '../lib/store'
import { westernChart, vedicChart, transitAspects, currentDasha, sadeSati } from '../lib/astro/charts'
import { gochar } from '../lib/astro/charts'
import { VEDIC_SIGNS, fmtDeg, GLYPH } from '../lib/astro/core'
import { NeedProfile, Disclaimer, Setup } from '../components/ui'
import { aspectText, HOUSE_THEME } from '../lib/interp'

export default function Horoscope() {
  const st = useStore(); const p = activeProfile(st)
  const [day, setDay] = useState(new Date().toISOString().slice(0, 10)); const [tab, setTab] = useState<'western' | 'vedic'>(st.prefs.tradition === 'vedic' ? 'vedic' : 'western')
  const w = useMemo(() => p ? westernChart(p, st.prefs.houseSystem) : null, [p, st.prefs.houseSystem])
  const v = useMemo(() => p ? vedicChart(p) : null, [p])
  if (!p || !w || !v) return <div className="page"><NeedProfile /></div>
  const at = new Date(day + 'T12:00:00Z')
  const asp = transitAspects(w, at); const g = gochar(v.moonSign, at); const cur = currentDasha(v.dasha, at); const ss = sadeSati(v.moonSign, at)
  return (
    <div className="page"><h1>Daily horoscope</h1>
      <div className="notice">This is a <b>personalised, chart-based</b> reading computed from real planetary transits to your birth chart (noon UTC on the chosen date). Generic sign-only horoscope text is not generated here.</div>
      <div className="row"><input type="date" style={{ width: 'auto' }} value={day} onChange={e => e.target.value && setDay(e.target.value)} />
        <div className="seg">{(['western', 'vedic'] as const).map(t => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div></div>
      {tab === 'western' ? <div className="panel" style={{ marginTop: 16 }}><h3>Transits to your natal planets</h3>
        {asp.length === 0 ? <p className="muted">No tight transit aspects on this day (orbs ≤3° fast planets, ≤2° slow planets). A quiet day in your chart.</p> :
          <table><thead><tr><th>Transit</th><th>Orb</th><th>Theme</th></tr></thead><tbody>{asp.map((a, i) => <tr key={i}><td>{a.transit} {a.name} natal {a.natal}</td><td>{a.orb}°</td><td className="muted">{aspectText(a.transit, a.natal, a.name)}</td></tr>)}</tbody></table>}
        <p className="faint">Aspects computed in the tropical zodiac. Reflection prompt: where does the most intense aspect touch my life today?</p></div>
      : <div className="panel" style={{ marginTop: 16 }}><h3>Gochar (transits from your natal Moon sign)</h3>
        <table><thead><tr><th>Graha</th><th>Now</th><th>House from Moon</th><th>Theme of that house</th></tr></thead><tbody>{g.map(x => <tr key={x.id}><td>{GLYPH[x.id]} {x.id}{x.retrograde && x.id !== 'Rahu' && x.id !== 'Ketu' ? ' ℞' : ''}</td><td>{fmtDeg(x.lon)} {VEDIC_SIGNS[x.sign]}</td><td>{x.houseFromMoon}</td><td className="muted">{HOUSE_THEME[x.houseFromMoon - 1]}</td></tr>)}</tbody></table>
        <p>Dasha on this day: {cur ? <b>{cur.md.lord} › {cur.ad?.lord} › {cur.pd?.lord}</b> : '—'} · Sade Sati: {ss.active ? ss.phase : 'not active'}</p></div>}
      <div className="panel"><h3>Weekly, monthly, yearly &amp; written readings</h3>
        <p className="muted">Pick any date above to see that day's transits. Narrative prose (plain-language summaries, love/career/money categories) needs an LLM and is not enabled.</p>
        <Setup title="Enable narrative readings with an LLM" env={['LLM_API_KEY=…   # server-side only (edge function)']}><p>The AI receives the structured transit data above and interprets it; it never calculates positions. See README for free-tier options.</p></Setup></div>
      <Disclaimer /></div>
  )
}
