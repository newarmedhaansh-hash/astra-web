import { useMemo, useState } from 'react'
import { useStore, activeProfile, saveReading, update } from '../lib/store'
import { westernChart, vedicChart, currentDasha, sadeSati } from '../lib/astro/charts'
import { SIGNS, VEDIC_SIGNS, signIndex } from '../lib/astro/core'
import { horoscope, CATEGORIES, Period } from '../lib/horoscope'
import { contextText } from '../lib/ground'
import { Disclaimer } from '../components/ui'
import { AIWrite } from '../components/AI'
import { shareCard } from '../lib/download'

export default function Horoscope() {
  const st = useStore(); const p = activeProfile(st)
  const [day, setDay] = useState(new Date().toISOString().slice(0, 10)); const [tab, setTab] = useState<'western' | 'vedic'>(st.prefs.tradition === 'vedic' ? 'vedic' : 'western')
  const [period, setPeriod] = useState<Period>('day'); const [mode, setMode] = useState<'personal' | 'sign'>(p ? 'personal' : 'sign'); const [sign, setSign] = useState(0)
  const w = useMemo(() => p ? westernChart(p, st.prefs.houseSystem) : null, [p, st.prefs.houseSystem])
  const v = useMemo(() => p ? vedicChart(p, st.prefs.ayanamsa) : null, [p, st.prefs.ayanamsa])
  const personal = mode === 'personal' && !!p
  const ref = !personal ? sign : tab === 'vedic' ? v!.moonSign : signIndex(w!.asc ?? w!.planets[0].lon)
  const at = useMemo(() => new Date(day + 'T12:00:00Z'), [day])
  const reading = useMemo(() => horoscope({ period, start: at, tradition: tab, ayanamsa: st.prefs.ayanamsa, sign: ref, natal: personal ? w! : undefined }), [period, at, tab, st.prefs.ayanamsa, ref, personal, w])
  const names = tab === 'vedic' ? VEDIC_SIGNS : SIGNS
  const label = { day: 'Daily', week: 'Weekly', month: 'Monthly', year: 'Yearly' }[period]
  const title = `${label} ${tab === 'vedic' ? 'Vedic' : 'Western'} reading · ${names[ref]}`
  const body = reading.map(r => `${r.label}\n${r.lines.join(' ') || 'No notable transit activity in this period.'}`).join('\n\n')
  const cur = v && personal ? currentDasha(v.dasha, at) : undefined
  const fav = st.saved.filter(s => s.kind === 'Horoscope')
  return (
    <div className="page"><h1>Horoscope</h1>
      <div className="notice">{personal ? <><b>Personalised</b>: based on transits to your birth chart ({tab === 'vedic' ? 'counted from your Moon sign' : 'houses counted from your rising sign, or Sun sign without a birth time'}).</> : <><b>General sign reading</b>: based only on where the planets are relative to the sign you pick, not on any birth chart.</>}</div>
      <div className="row">
        <div className="seg">{(['day', 'week', 'month', 'year'] as const).map(x => <button key={x} className={period === x ? 'on' : ''} onClick={() => setPeriod(x)}>{{ day: 'Daily', week: 'Weekly', month: 'Monthly', year: 'Yearly' }[x]}</button>)}</div>
        <div className="seg">{(['western', 'vedic'] as const).map(t => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>
        <div className="seg">{p && <button className={mode === 'personal' ? 'on' : ''} onClick={() => setMode('personal')}>My chart</button>}<button className={mode === 'sign' ? 'on' : ''} onClick={() => setMode('sign')}>By sign</button></div>
        {!personal && <select style={{ width: 'auto' }} value={sign} onChange={e => setSign(+e.target.value)}>{names.map((n, i) => <option key={n} value={i}>{n}</option>)}</select>}
        <input type="date" aria-label="Start date" style={{ width: 'auto' }} value={day} onChange={e => e.target.value && setDay(e.target.value)} />
      </div>
      <div className="panel row" style={{ marginTop: 16, justifyContent: 'space-between' }}><h3 style={{ margin: 0 }}>{title}</h3>
        <div className="row"><button className="btn ghost" onClick={() => shareCard(`${names[ref]}`, `${label} · ${day}`, reading.filter(r => r.lines.length).slice(0, 3).map(r => `${r.label}: ${r.lines[0]}`))}>Share card</button>
          <button className="btn ghost" onClick={() => saveReading('Horoscope', `${title} · ${day}`, body)}>Save favourite</button></div></div>
      <div className="grid g2">{reading.map(r => <div className="panel" key={r.id}><h3>{r.label}</h3>{r.lines.map((l, i) => <p key={i}>{l}</p>)}{!r.lines.length && <p className="muted">No notable transit activity for this area in this period.</p>}<small className="faint">Reflect: what in {CATEGORIES.find(c => c.id === r.id)!.label.toLowerCase()} deserves attention?</small></div>)}</div>
      {cur && tab === 'vedic' && <div className="panel"><p>Dasha on this date: <b>{cur.md.lord} › {cur.ad?.lord} › {cur.pd?.lord}</b> · Sade Sati: {sadeSati(v!.moonSign, at, st.prefs.ayanamsa).phase ?? 'not active'}</p></div>}
      <div className="panel"><h3>Plain-language summary</h3><AIWrite label="Write it for me" title={`${title} · ${day}`} context={(personal && p ? contextText(p, st.prefs, st.tarot[0]) + '\n' : '') + `READING DATA (${title}, starting ${day}):\n${body}`} task={`Summarise this ${period} reading in under 200 words, using only the READING DATA. Do not add events or positions.`} /></div>
      {fav.length > 0 && <div className="panel"><h3>Saved readings</h3>{fav.map(f => <details key={f.id}><summary>{f.title}</summary><p style={{ whiteSpace: 'pre-wrap' }}>{f.text}</p><button className="btn ghost" onClick={() => update(s => ({ ...s, saved: s.saved.filter(x => x.id !== f.id) }))}>Delete</button></details>)}</div>}
      <Disclaimer /></div>
  )
}
