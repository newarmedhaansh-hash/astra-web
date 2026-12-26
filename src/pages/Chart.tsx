import { useMemo, useState } from 'react'
import { useStore, activeProfile, update, uid, saveReading } from '../lib/store'
import { VARGAS, Varga, vargaSign, ashtakavarga, kaalSarp, functionalNature, housesRuled, isCombust } from '../lib/astro/vedic'
import { vedicReports, westernReports, Report } from '../lib/reports'
import Timing from '../components/Timing'
import { AIWrite } from '../components/AI'
import { contextText } from '../lib/ground'
import { westernChart, vedicChart, grahaAspects, conjunctions, vedicYogas, subPeriods, currentDasha, sadeSati, ASPECT_ORB_NOTE } from '../lib/astro/charts'
import { SIGNS, VEDIC_SIGNS, GLYPH, fmtDeg, HouseSystem, AYANAMSA_LABEL, signIndex, Ayanamsa } from '../lib/astro/core'
import { Wheel, SouthIndian, NorthIndian } from '../components/Wheels'
import { NeedProfile, Warnings, Disclaimer, fmtDate, fmtDay } from '../components/ui'
import { placementText, aspectText } from '../lib/interp'

export default function Chart() {
  const st = useStore(); const p = activeProfile(st)
  const [tab, setTab] = useState<'vedic' | 'western' | 'strength' | 'reports' | 'timing' | 'compare'>(st.prefs.tradition === 'western' ? 'western' : 'vedic')
  const [fmt, setFmt] = useState<'north' | 'south'>('north'); const [div, setDiv] = useState<Varga>('D1')
  const [sel, setSel] = useState<string>('Sun'); const [note, setNote] = useState(''); const [rt, setRt] = useState<'vedic' | 'western'>(st.prefs.tradition === 'western' ? 'western' : 'vedic')
  const ay = st.prefs.ayanamsa
  const hs = st.prefs.houseSystem
  const w = useMemo(() => p ? westernChart(p, hs) : null, [p, hs])
  const v = useMemo(() => p ? vedicChart(p, ay) : null, [p, ay])
  if (!p || !w || !v) return <div className="page"><NeedProfile /></div>
  const now = new Date(); const cur = currentDasha(v.dasha, now); const ss = sadeSati(v.moonSign, now, ay)
  const items = v.planets.map(x => ({ id: x.id as string, sign: vargaSign(x.lon, div) }))
  const lagnaDiv = v.lagna === undefined ? undefined : vargaSign(v.lagna, div)
  const withLagna = lagnaDiv !== undefined ? [...items, { id: 'Lagna', sign: lagnaDiv }] : items
  const sp = v.planets.find(x => x.id === sel) ?? v.planets[0]
  const yogas = v.timeKnown ? vedicYogas(v) : vedicYogas(v).filter(y => !y.name.includes('Yoga (Pancha') && !y.name.includes('Dosha'))
  return (
    <div className="page">
      <h1>{p.label}'s birth chart</h1>
      <p className="muted">{p.year}-{String(p.month).padStart(2, '0')}-{String(p.day).padStart(2, '0')} {p.hour !== undefined ? `${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}` : '(time unknown)'} · {p.place} · {p.zone} · UTC {fmtDate(w.utc, 'UTC')}</p>
      {st.profiles.length > 1 && <select style={{ maxWidth: 260 }} value={p.id} onChange={e => update(s => ({ ...s, activeId: e.target.value }))}>{st.profiles.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}</select>}
      <Warnings list={Array.from(new Set([...w.warnings, ...v.warnings]))} />
      <div className="seg" role="tablist" style={{ margin: '12px 0' }}>{(['vedic', 'western', 'strength', 'reports', 'timing', 'compare'] as const).map(t => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>

      {tab === 'western' && <>
        <div className="grid g2"><div className="panel"><Wheel chart={w} /><div className="row"><label style={{ margin: 0 }}>House system</label>
          <select style={{ width: 'auto' }} value={hs} onChange={e => update(s => ({ ...s, prefs: { ...s.prefs, houseSystem: e.target.value as HouseSystem } }))}><option value="placidus">Placidus</option><option value="whole-sign">Whole Sign</option><option value="equal">Equal</option></select></div></div>
        <div className="panel"><h3>Placements (tropical)</h3><table><thead><tr><th></th><th>Planet</th><th>Position</th><th>House</th></tr></thead><tbody>
          {w.asc !== undefined && <tr><td>Asc</td><td>Ascendant</td><td>{fmtDeg(w.asc)} {SIGNS[signIndex(w.asc)]}</td><td>1</td></tr>}
          {w.mc !== undefined && <tr><td>MC</td><td>Midheaven</td><td>{fmtDeg(w.mc)} {SIGNS[signIndex(w.mc)]}</td><td>10</td></tr>}
          {w.planets.map(x => <tr key={x.id}><td>{GLYPH[x.id]}</td><td>{x.id === 'Rahu' ? 'North Node' : x.id === 'SouthNode' ? 'South Node' : x.id}</td><td>{fmtDeg(x.lon)} {SIGNS[x.sign]}{x.retrograde && x.id !== 'Rahu' && x.id !== 'SouthNode' ? ' ℞' : ''}</td><td>{x.house ?? '—'}</td></tr>)}</tbody></table>
          <p className="faint">Chiron is integrated from NASA JPL reference positions. Nodes are mean nodes.</p></div></div>
        <div className="panel"><h3>Aspects</h3><p className="faint">{ASPECT_ORB_NOTE}</p><table><thead><tr><th>Aspect</th><th>Orb</th><th>Meaning (keyword-based)</th></tr></thead><tbody>
          {w.aspects.map((a, i) => <tr key={i}><td>{a.a} {a.name} {a.b}</td><td>{a.orb}°</td><td className="muted">{aspectText(a.a, a.b, a.name)}</td></tr>)}</tbody></table></div>
        <div className="panel"><h3>Reading, tied to your placements</h3>{w.planets.slice(0, 7).map(x => <p key={x.id}><b>{x.id} in {SIGNS[x.sign]}{x.house ? ` · house ${x.house}` : ''}.</b> {placementText(x.id, SIGNS[x.sign], x.house)}</p>)}<Disclaimer /></div>
      </>}

      {tab === 'vedic' && <>
        <div className="panel row" style={{ justifyContent: 'space-between' }}><div><span className="pill">Sidereal</span> <select style={{ width: 'auto' }} aria-label="Ayanamsa" value={ay} onChange={e => update(s => ({ ...s, prefs: { ...s.prefs, ayanamsa: e.target.value as Ayanamsa } }))}>{Object.entries(AYANAMSA_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select> <span className="pill">{v.ayanamsa.toFixed(4)}°</span> <span className="pill">Whole Sign houses</span></div>
          <div className="row"><div className="seg">{(['north', 'south'] as const).map(f => <button key={f} className={fmt === f ? 'on' : ''} onClick={() => setFmt(f)}>{f === 'north' ? 'North' : 'South'} Indian</button>)}</div>
          <select style={{ width: 'auto' }} aria-label="Divisional chart" value={div} onChange={e => setDiv(e.target.value as Varga)}>{Object.entries(VARGAS).map(([k, x]) => <option key={k} value={k} disabled={!v.timeKnown && k !== 'D1'}>{k} {x.name}</option>)}</select></div></div>
        <p className="faint">{div} {VARGAS[div].name}: traditionally read for {VARGAS[div].use}. Divisional charts are very sensitive to the exact birth time.</p>
        <div className="grid g2">
          <div className="panel">{fmt === 'north' && lagnaDiv !== undefined ? <NorthIndian items={withLagna} lagnaSign={lagnaDiv} title={div} /> : <SouthIndian items={withLagna} lagnaSign={lagnaDiv} title={div} />}
            {fmt === 'north' && lagnaDiv === undefined && <p className="faint">North Indian format needs a Lagna (birth time); showing South Indian.</p>}</div>
          <div className="panel"><h3>Kundli</h3><p>{v.lagna !== undefined && <>Lagna: <b>{VEDIC_SIGNS[v.lagnaSign!]}</b> {fmtDeg(v.lagna)} · {v.lagnaNakshatra!.name} pada {v.lagnaNakshatra!.pada}<br /></>}Rashi (Moon sign): <b>{VEDIC_SIGNS[v.moonSign]}</b> · Nakshatra: <b>{v.planets[1].nakshatra.name}</b> pada {v.planets[1].nakshatra.pada}</p>
            <table><thead><tr><th>Graha</th><th>Position</th><th>Nakshatra</th><th>H</th><th>Dignity</th></tr></thead><tbody>{v.planets.map(x => <tr key={x.id} onClick={() => setSel(x.id)} style={{ cursor: 'pointer' }}><td>{GLYPH[x.id]} {x.id}{x.retrograde && x.id !== 'Rahu' && x.id !== 'Ketu' ? ' ℞' : ''}</td><td>{fmtDeg(x.lon)} {VEDIC_SIGNS[x.sign]}</td><td>{x.nakshatra.name} {x.nakshatra.pada}</td><td>{x.house ?? '—'}</td><td>{x.dignity}</td></tr>)}</tbody></table>
            <p className="faint">Rahu/Ketu are the mean nodes. Select a row for analysis below.</p></div>
        </div>
        <div className="panel"><h3>{sel} analysis</h3><p>{placementText(sp.id, SIGNS[sp.sign], sp.house)} <br /><b>Sign:</b> {VEDIC_SIGNS[sp.sign]} · <b>Nakshatra lord:</b> {sp.nakshatra.lord} · <b>Dignity:</b> {sp.dignity}
          <br /><b>Aspects received:</b> {grahaAspects(v.planets).filter(a => a.to === sp.id).map(a => `${a.from} (${a.kind})`).join(', ') || 'none'}
          <br /><b>Conjunct:</b> {v.planets.filter(o => o.sign === sp.sign && o.id !== sp.id).map(o => o.id).join(', ') || 'none'}</p>
          <small className="faint">Aspects use graha drishti: all planets 7th; Mars 4th/8th; Jupiter 5th/9th; Saturn 3rd/10th, counted by sign.</small></div>
        <div className="grid g2">
          <div className="panel"><h3>Vimshottari Dasha</h3>
            {cur && <p>Now: <b>{cur.md.lord}</b> Mahadasha → <b>{cur.ad?.lord}</b> Antardasha → <b>{cur.pd?.lord}</b> Pratyantardasha<br /><small className="muted">Antardasha until {cur.ad && fmtDay(cur.ad.end)}</small></p>}
            <table><thead><tr><th>Mahadasha</th><th>From</th><th>To</th></tr></thead><tbody>{v.dasha.map(d => <tr key={d.start.getTime()}><td>{d.lord}</td><td>{fmtDay(d.start)}</td><td>{fmtDay(d.end)}</td></tr>)}</tbody></table>
            {cur && <details><summary>Antardashas in {cur.md.lord} Mahadasha</summary><table><tbody>{subPeriods(cur.md).map(d => <tr key={d.start.getTime()}><td>{d.lord}</td><td>{fmtDay(d.start)}</td><td>{fmtDay(d.end)}</td></tr>)}</tbody></table></details>}
            <p className="faint">Year length 365.25 days; start balance from the Moon's position in its nakshatra.</p></div>
          <div className="panel"><h3>Sade Sati</h3><p>{ss.active ? <><span className="pill warn">Active</span> {ss.phase}.</> : <span className="pill ok">Not active</span>} Saturn is in {VEDIC_SIGNS[ss.saturnSign]}; natal Moon is in {VEDIC_SIGNS[v.moonSign]}.</p>
            <p className="faint">Sade Sati is the traditional ~7.5-year period when Saturn transits the 12th, 1st and 2nd signs from the natal Moon. Its interpretation varies widely; treat it as a theme of effort and review, not misfortune.</p>
            <h3>Yogas & flags (with rules)</h3>{yogas.map(y => <div key={y.name} style={{ marginBottom: 8 }}><span className={'pill ' + (y.present ? 'ok' : 'no')}>{y.present ? 'Present' : 'Absent'}</span> <b>{y.name}</b><br /><small className="muted">Rule: {y.rule} {y.detail}</small></div>)}</div>
        </div>
        <div className="panel"><h3>Conjunctions</h3>{conjunctions(v.planets).map(c => <p key={c.sign}>{VEDIC_SIGNS[c.sign]}: {c.ids.join(' + ')}</p>)}{conjunctions(v.planets).length === 0 && <p className="muted">None.</p>}<Disclaimer /></div>
      </>}

      {tab === 'strength' && <>
        <div className="panel"><h3>Planetary roles and condition</h3><table><thead><tr><th>Graha</th><th>Dignity</th><th>Combust</th><th>Rules houses</th><th>Functional nature for this Lagna</th></tr></thead><tbody>
          {v.planets.map(x => <tr key={x.id}><td>{x.id}</td><td>{x.dignity}</td><td>{isCombust(x, v.planets[0]) ? 'Yes' : 'No'}</td><td>{v.lagnaSign !== undefined && x.id !== 'Rahu' && x.id !== 'Ketu' ? housesRuled(x.id, v.lagnaSign).join(', ') : '—'}</td><td className="muted">{v.lagnaSign !== undefined ? functionalNature(x.id, v.lagnaSign) : 'Needs birth time'}</td></tr>)}</tbody></table></div>
        <Ashtaka v={v} />
        <div className="panel">{(() => { const k = kaalSarp(v); return <p><span className={'pill ' + (k.present ? 'warn' : 'no')}>{k.present ? 'Present' : 'Absent'}</span> <b>{k.name}</b><br /><small className="muted">Rule: {k.rule} {k.detail}</small></p> })()}</div>
      </>}

      {tab === 'reports' && <>
        <div className="seg">{(['vedic', 'western'] as const).map(t => <button key={t} className={rt === t ? 'on' : ''} onClick={() => setRt(t)}>{t === 'vedic' ? 'Vedic' : 'Western'}</button>)}</div>
        {rt === 'vedic' && !v.timeKnown && <div className="notice">Vedic reports are built on houses, which need a birth time.</div>}
        {(rt === 'vedic' ? vedicReports(v) : westernReports(w)).map((r: Report) => <div className="panel" key={rt + r.title}><h3>{r.title}</h3>{r.paragraphs.map((t, i) => <p key={i}>{t}</p>)}
          <AIWrite label="Explain simply with AI" title={`${r.title} · ${p.label}`} context={contextText(p, st.prefs) + `
REPORT DATA (${rt}, ${r.title}):
` + r.paragraphs.join('\n')} task={`Explain the "${r.title}" report in plain language in under 200 words. Use only the REPORT DATA and name the placements.`}
            extra={<button className="btn ghost" onClick={() => saveReading('Report', `${rt === 'vedic' ? 'Vedic' : 'Western'} · ${r.title} · ${p.label}`, r.paragraphs.join('\n'))}>Save report</button>} /></div>)}
        <Disclaimer />
      </>}

      {tab === 'timing' && <Timing birth={p} />}

      {tab === 'compare' && <div className="panel"><h3>Vedic vs Western — same sky, different frames</h3>
        <table><thead><tr><th></th><th>Vedic (sidereal)</th><th>Western (tropical)</th></tr></thead><tbody>
          <tr><td>Sun</td><td>{VEDIC_SIGNS[v.planets[0].sign]} {fmtDeg(v.planets[0].lon)}</td><td>{SIGNS[w.planets[0].sign]} {fmtDeg(w.planets[0].lon)}</td></tr>
          <tr><td>Moon</td><td>{VEDIC_SIGNS[v.moonSign]} · {v.planets[1].nakshatra.name}</td><td>{SIGNS[w.planets[1].sign]}</td></tr>
          <tr><td>Ascendant</td><td>{v.lagnaSign !== undefined ? 'Lagna ' + VEDIC_SIGNS[v.lagnaSign] : '—'}</td><td>{w.asc !== undefined ? 'Rising ' + SIGNS[signIndex(w.asc)] : '—'}</td></tr>
          <tr><td>Houses</td><td>Whole Sign</td><td>{w.houses?.system ?? '—'}</td></tr>
          <tr><td>Main timing</td><td>Vimshottari Dasha</td><td>Transits (see Daily Horoscope)</td></tr></tbody></table>
        <div className="notice">The two zodiacs are offset by the ayanamsa, currently {v.ayanamsa.toFixed(2)}° — nearly a full sign for planets within ~{v.ayanamsa.toFixed(0)}° of a sign boundary, which is why the Sun sign often differs. The systems are computed separately and never blended; each has its own interpretive tradition.</div></div>}
      <div className="panel"><h3>My notes on this chart</h3><textarea rows={2} value={note} onChange={e => setNote(e.target.value)} placeholder="Something you noticed…" />
        <p><button className="btn ghost" disabled={!note.trim()} onClick={() => { update(s => ({ ...s, journal: [{ id: uid(), date: new Date().toISOString(), mood: '', tag: 'chart note', text: note.trim(), attach: p.label }, ...s.journal] })); setNote('') }}>Add note</button></p>
        {st.journal.filter(j => j.tag === 'chart note' && j.attach === p.label).map(j => <p key={j.id}><small className="muted">{new Date(j.date).toLocaleDateString()}</small> {j.text}</p>)}</div>
    </div>
  )
}
function Ashtaka({ v }: { v: ReturnType<typeof vedicChart> }) {
  const a = ashtakavarga(v)
  if (!a) return <div className="panel"><h3>Ashtakavarga</h3><p className="muted">Needs a birth time.</p></div>
  return <div className="panel" style={{ overflowX: 'auto' }}><h3>Ashtakavarga (benefic points per sign)</h3><table><thead><tr><th></th>{VEDIC_SIGNS.map(x => <th key={x} title={x}>{x.slice(0, 3)}</th>)}</tr></thead><tbody>
    {Object.entries(a.bav).map(([k, row]) => <tr key={k}><td>{k}</td>{row.map((n, i) => <td key={i}>{n}</td>)}</tr>)}<tr><td><b>Sarva</b></td>{a.sav.map((n, i) => <td key={i}><b style={{ color: n >= 30 ? '#8fd1b2' : n < 25 ? '#e8c36a' : undefined }}>{n}</b></td>)}</tr></tbody></table>
    <p className="faint">Parashari method, before reductions. Signs with 30 or more total points are traditionally read as stronger for transits, under 25 as weaker. The total is always 337.</p></div>
}
