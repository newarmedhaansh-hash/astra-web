import { useMemo, useState } from 'react'
import { SavedProfile, useStore } from '../lib/store'
import { solarReturnChart, progressions } from '../lib/astro/western'
import { transitAspects, westernChart } from '../lib/astro/charts'
import { SIGNS, fmtDeg, signIndex } from '../lib/astro/core'
import { Wheel } from './Wheels'
import PlacePicker from './PlacePicker'
import type { Place } from '../lib/geo'
import { aspectText, PLANET_THEME } from '../lib/interp'
import { fmtDate } from './ui'

export default function Timing({ birth }: { birth: SavedProfile }) {
  const st = useStore()
  const [year, setYear] = useState(new Date().getFullYear()); const [place, setPlace] = useState<Place | null>(null); const [day, setDay] = useState(new Date().toISOString().slice(0, 10))
  const where = place ?? { lat: birth.lat, lon: birth.lon }
  const sr = useMemo(() => solarReturnChart(birth, year, where), [birth, year, where.lat, where.lon])
  const at = useMemo(() => new Date(day + 'T12:00:00Z'), [day])
  const pr = useMemo(() => progressions(birth, at), [birth, at])
  const tr = useMemo(() => transitAspects(westernChart(birth, st.prefs.houseSystem), at), [birth, at, st.prefs.houseSystem])
  return <>
    <div className="panel"><h3>Solar return</h3><p className="muted">The chart for the moment the Sun returns to its birth position, read for the year that follows.</p>
      <div className="grid g2"><div><label>Year</label><input type="number" min={1900} max={2100} value={year} onChange={e => { const n = +e.target.value; if (n >= 1900 && n <= 2100) setYear(n) }} /></div>
        <div><label>Where you are for that birthday (optional; default birth place)</label><PlacePicker value={place} onPick={setPlace} /></div></div>
      <p>Return moment: <b>{fmtDate(sr.moment)}</b> (your time zone){!birth.hour && birth.hour !== 0 ? ' — approximate, because the birth time is unknown' : ''}</p>
      <div className="grid g2"><Wheel chart={sr.chart} /><table><tbody>{sr.chart.asc !== undefined && <tr><td>Ascendant</td><td>{SIGNS[signIndex(sr.chart.asc)]}</td></tr>}{sr.chart.planets.slice(0, 7).map(p => <tr key={p.id}><td>{p.id}</td><td>{fmtDeg(p.lon)} {SIGNS[p.sign]} · house {p.house}</td></tr>)}</tbody></table></div></div>
    <div className="panel"><label>Date for progressions and transits</label><input type="date" style={{ width: 'auto' }} value={day} onChange={e => e.target.value && setDay(e.target.value)} />
      <h3 style={{ marginTop: 12 }}>Secondary progressions (a day for a year)</h3><table><tbody>{pr.planets.map(p => <tr key={p.id}><td>{p.id}</td><td>{fmtDeg(p.lon)} {SIGNS[p.sign]}</td><td className="muted">{PLANET_THEME[p.id]}</td></tr>)}</tbody></table>
      <b>Progressed aspects to your birth chart (within 1°)</b>{pr.hits.length === 0 && <p className="muted">None on this date.</p>}{pr.hits.map((h, i) => <p key={i}>Progressed {h.p} {h.name.toLowerCase()} natal {h.natal} ({h.orb}°). <span className="muted">{aspectText(h.p, h.natal, h.name)}</span></p>)}</div>
    <div className="panel"><h3>Transits to your birth chart</h3>{tr.length === 0 && <p className="muted">No tight aspects on this date.</p>}{tr.map((t, i) => <p key={i}>{t.transit} {t.name.toLowerCase()} natal {t.natal} ({t.orb}°). <span className="muted">{aspectText(t.transit, t.natal, t.name)}</span></p>)}</div>
  </>
}
