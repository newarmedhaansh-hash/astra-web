import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore, saveReading } from '../lib/store'
import { westernChart, vedicChart, findAspects, resolveBirth } from '../lib/astro/charts'
import { compositeChart } from '../lib/astro/western'
import { ashtakoota, numerologyMatch } from '../lib/astro/match'
import { lifePath } from '../lib/numerology'
import { SIGNS, fmtDeg } from '../lib/astro/core'
import { Disclaimer } from '../components/ui'
import { Wheel } from '../components/Wheels'
import { AIWrite } from '../components/AI'
import { aspectText, PLANET_THEME } from '../lib/interp'

const KEY = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']
export default function Compat() {
  const st = useStore()
  const [a, setA] = useState(st.profiles[0]?.id ?? ''); const [b, setB] = useState(st.profiles[1]?.id ?? ''); const [ok, setOk] = useState(false)
  const [tab, setTab] = useState<'vedic' | 'western' | 'numerology'>('vedic')
  if (st.profiles.length < 2) return <div className="page"><h1>Compatibility</h1><div className="panel"><p>Add a second birth profile (with that person's consent) to compare charts.</p><Link className="btn" to="/onboarding">Add profile</Link></div></div>
  const pa = st.profiles.find(x => x.id === a), pb = st.profiles.find(x => x.id === b)
  const ready = ok && pa && pb && a !== b
  let body = null
  if (ready) {
    const va = vedicChart(pa, st.prefs.ayanamsa), vb = vedicChart(pb, st.prefs.ayanamsa), wa = westernChart(pa, st.prefs.houseSystem), wb = westernChart(pb, st.prefs.houseSystem)
    const timeWarn = (!va.timeKnown || !vb.timeKnown) && <div className="notice">A birth time is missing, so the Moon position (and the nakshatra-based scores) may be wrong.</div>
    if (tab === 'vedic') {
      const r = ashtakoota(va.planets[1].lon, vb.planets[1].lon)
      const mars = (v: typeof va) => v.lagnaSign === undefined ? 'unknown (no birth time)' : [1, 2, 4, 7, 8, 12].includes(v.planets.find(p => p.id === 'Mars')!.house!) ? 'present' : 'absent'
      const text = r.kootas.map(k => `${k.name}: ${k.score}/${k.max} (${pa.label}: ${k.a}; ${pb.label}: ${k.b}) — ${k.meaning}`).join('\n')
      body = <div className="panel">{timeWarn}<h3>Ashtakoota (Guna Milan): {r.total} of 36</h3>
        <p className="faint">{pa.label} takes the traditional "bride" role and {pb.label} the "groom" role; some factors change if you swap them. Scoring tables differ between traditions, and cancellations (parihara) are not applied.</p>
        <table><thead><tr><th>Koota</th><th>{pa.label}</th><th>{pb.label}</th><th>Points</th><th>Looks at</th></tr></thead><tbody>{r.kootas.map(k => <tr key={k.name}><td>{k.name}</td><td>{k.a}</td><td>{k.b}</td><td>{k.score}/{k.max}</td><td className="muted">{k.meaning}</td></tr>)}</tbody></table>
        <p>Traditionally 18 or more is considered acceptable. This is a traditional count, not a measure of whether a relationship will work.</p>
        <p>Mangal Dosha (from Lagna): {pa.label} — {mars(va)}; {pb.label} — {mars(vb)}.</p>
        <button className="btn ghost" onClick={() => saveReading('Compatibility', `Guna Milan · ${pa.label} & ${pb.label}`, `Total ${r.total}/36\n${text}`)}>Save report</button>
        <AIWrite label="Discuss with AI" title="Compatibility discussion" context={`ASHTAKOOTA between ${pa.label} and ${pb.label}: total ${r.total}/36\n${text}`} task="In under 220 words, describe areas of harmony and of difference, communication themes and two reflection questions. Do not predict whether the relationship will succeed." /></div>
    } else if (tab === 'western') {
      const hits: { x: string; y: string; name: string; orb: number }[] = []
      for (const x of wa.planets.filter(p => KEY.includes(p.id))) for (const y of wb.planets.filter(p => KEY.includes(p.id))) { const r = findAspects([{ id: 'a', lon: x.lon }, { id: 'b', lon: y.lon }])[0]; if (r) hits.push({ x: x.id, y: y.id, name: r.name, orb: r.orb }) }
      hits.sort((m, n) => m.orb - n.orb)
      const harmony = hits.filter(h => h.name === 'Trine' || h.name === 'Sextile'), friction = hits.filter(h => h.name === 'Square' || h.name === 'Opposition')
      const group = (title: string, ids: string[]) => <><h3>{title}</h3>{hits.filter(h => ids.includes(h.x) || ids.includes(h.y)).slice(0, 4).map((h, i) => <p key={i}>{pa.label}'s {h.x} {h.name.toLowerCase()} {pb.label}'s {h.y} ({h.orb}°). <span className="muted">{aspectText(h.x, h.y, h.name)}</span></p>)}</>
      const comp = compositeChart(wa, wb)
      const text = hits.slice(0, 14).map(h => `${pa.label} ${h.x} ${h.name} ${pb.label} ${h.y}`).join('\n')
      body = <>{timeWarn}<div className="panel"><h3>Synastry overview</h3><p>{harmony.length} flowing aspects (trine, sextile) and {friction.length} tense ones (square, opposition) between personal planets.</p>
          {group('Venus & Mars: attraction', ['Venus', 'Mars'])}{group('Moon: emotional dynamics', ['Moon'])}{group('Mercury: communication', ['Mercury'])}
          <p className="muted">Reflection: where do we find ease, and where do we need to talk more openly?</p>
          <button className="btn ghost" onClick={() => saveReading('Compatibility', `Synastry · ${pa.label} & ${pb.label}`, text)}>Save report</button>
          <AIWrite label="Discuss with AI" title="Synastry discussion" context={`SYNASTRY ASPECTS:\n${text}`} task="In under 220 words, describe harmony, differences and communication themes using only these aspects. Do not predict success or failure." /></div>
        <div className="grid g2"><div className="panel"><h3>Composite chart (midpoints)</h3><Wheel chart={comp} /></div><div className="panel"><h3>Composite placements</h3><table><tbody>{comp.planets.filter(p => KEY.includes(p.id)).map(p => <tr key={p.id}><td>{p.id}</td><td>{fmtDeg(p.lon)} {SIGNS[p.sign]}{p.house ? ` · house ${p.house}` : ''}</td><td className="muted">{PLANET_THEME[p.id]}</td></tr>)}</tbody></table><p className="faint">Read as the relationship's own themes. Houses are Whole Sign from the composite Ascendant.</p></div></div></>
    } else {
      const na = lifePath(pa.year, pa.month, pa.day), nb = lifePath(pb.year, pb.month, pb.day)
      body = <div className="panel"><h3>Life Path {na.value} and {nb.value}</h3><p>{numerologyMatch(na.value, nb.value)}</p><p className="faint">Concord groups: 1-5-7, 2-4-8, 3-6-9. Master numbers are compared by their root.</p></div>
    }
    void resolveBirth
  }
  return (
    <div className="page"><h1>Compatibility</h1>
      <div className="panel"><div className="grid g2"><div><label>Person A</label><select value={a} onChange={e => { setA(e.target.value); setOk(false) }}>{st.profiles.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}</select></div><div><label>Person B</label><select value={b} onChange={e => { setB(e.target.value); setOk(false) }}>{st.profiles.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}</select></div></div>
        <label style={{ display: 'flex', gap: 8 }}><input type="checkbox" style={{ width: 'auto' }} checked={ok} onChange={e => setOk(e.target.checked)} />Both people have consented to this analysis.</label>
        {a === b && <div className="notice">Pick two different profiles.</div>}</div>
      <div className="seg">{(['vedic', 'western', 'numerology'] as const).map(t => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>
      <div style={{ marginTop: 12 }}>{body ?? <p className="muted">Tick the consent box to see results.</p>}</div>
      <Disclaimer /></div>
  )
}
