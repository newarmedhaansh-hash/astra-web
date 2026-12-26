import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { searchPlaces, Place } from '../lib/geo'
import { update, uid, useStore, SavedProfile } from '../lib/store'

export default function Onboarding() {
  const nav = useNavigate(); const st = useStore()
  const [params] = useSearchParams(); const edit = st.profiles.find(p => p.id === params.get('edit'))
  const two = (n: number) => String(n).padStart(2, '0')
  const [name, setName] = useState(edit?.name || edit?.label || ''); const [date, setDate] = useState(edit ? `${edit.year}-${two(edit.month)}-${two(edit.day)}` : ''); const [time, setTime] = useState(edit?.hour !== undefined ? `${two(edit.hour)}:${two(edit.minute!)}` : ''); const [noTime, setNoTime] = useState(!!edit && edit.hour === undefined)
  const [q, setQ] = useState(''); const [places, setPlaces] = useState<Place[]>([]); const [place, setPlace] = useState<Place | null>(null)
  const [searching, setSearching] = useState(false); const [err, setErr] = useState('')
  const [manual, setManual] = useState(!!edit); const [lat, setLat] = useState(edit ? String(edit.lat) : ''); const [lon, setLon] = useState(edit ? String(edit.lon) : ''); const [zone, setZone] = useState(edit?.zone ?? '')
  const [consent, setConsent] = useState(!!edit); const own = edit ? edit.own : st.profiles.length === 0
  const [prefs, setPrefs] = useState(st.prefs)
  // Browsers list some zones under older names (e.g. Asia/Calcutta), so keep the saved one selectable.
  const zones: string[] = Array.from(new Set([...(edit ? [edit.zone] : []), ...((Intl as any).supportedValuesOf?.('timeZone') ?? [])]))

  useEffect(() => {
    if (q.trim().length < 2 || place) { setPlaces([]); return }
    const ac = new AbortController(); setSearching(true); setErr('')
    const t = setTimeout(() => searchPlaces(q, ac.signal).then(setPlaces).catch(e => e.name !== 'AbortError' && setErr(e.message + '. You can enter coordinates manually.')).finally(() => setSearching(false)), 350)
    return () => { clearTimeout(t); ac.abort() }
  }, [q, place])

  function save() {
    setErr('')
    const m = date.match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return setErr('Enter a valid date of birth.')
    const y = +m[1]; if (y < 1800 || y > 2100) return setErr('Year must be between 1800 and 2100.')
    let la: number, lo: number, tz: string, label: string
    if (manual) { la = +lat; lo = +lon; tz = zone; label = edit && la === edit.lat && lo === edit.lon && edit.place ? edit.place : `${lat}, ${lon}`; if (!isFinite(la) || !isFinite(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180 || !tz) return setErr('Enter valid latitude, longitude (east positive) and time zone.') }
    else { if (!place) return setErr('Choose a birth place from the search results.'); la = place.lat; lo = place.lon; tz = place.zone; label = `${place.name}, ${place.country}` }
    if (!consent) return setErr('Please confirm consent to store this birth data on this device.')
    let hour: number | undefined, minute: number | undefined
    if (!noTime) { const t = time.match(/^(\d{2}):(\d{2})/); if (!t) return setErr('Enter the birth time, or tick "I don\'t know my birth time".'); hour = +t[1]; minute = +t[2] }
    const p: SavedProfile = { id: edit?.id ?? uid(), label: name.trim() || 'Me', name: name.trim(), year: y, month: +m[2], day: +m[3], hour, minute, zone: tz, lat: la, lon: lo, place: label, own, consent }
    update(s => ({ ...s, profiles: edit ? s.profiles.map(x => x.id === p.id ? p : x) : [...s.profiles, p], activeId: p.id, prefs }))
    nav(edit ? '/settings' : '/')
  }
  return (
    <div className="page" style={{ maxWidth: 720 }}>
      <h1>{edit ? 'Edit birth profile' : own ? 'Welcome to ASTRA' : 'Add a birth profile'}</h1>
      <p className="muted">Your birth details power every calculation. They are stored only in this browser.</p>
      <div className="panel">
        <label>Display name</label><input value={name} onChange={e => setName(e.target.value)} placeholder="Preferred name" />
        <label>Date of birth</label><input type="date" value={date} onChange={e => setDate(e.target.value)} />
        <label>Birth time (local clock time)</label><input type="time" value={time} disabled={noTime} onChange={e => setTime(e.target.value)} />
        <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" style={{ width: 'auto' }} checked={noTime} onChange={e => setNoTime(e.target.checked)} />I don't know my birth time</label>
        {noTime && <div className="notice">Without a birth time ASTRA omits the Ascendant, houses and divisional charts, and the Moon position (and Vedic Dasha timing) becomes approximate.</div>}
        <label>Birth place</label>
        {!manual ? <>
          <input value={place ? `${place.name}, ${place.admin ?? ''} ${place.country}` : q} onChange={e => { setPlace(null); setQ(e.target.value) }} placeholder="Search a city…" />
          {searching && <div className="skel" />}
          {places.map((p, i) => <button key={i} className="btn ghost" style={{ display: 'block', width: '100%', textAlign: 'left', marginTop: 6 }} onClick={() => setPlace(p)}>{p.name}{p.admin ? ', ' + p.admin : ''}, {p.country} <small>· {p.lat.toFixed(2)}, {p.lon.toFixed(2)} · {p.zone}</small></button>)}
          <small className="faint">Only the text you type here is sent to Open-Meteo's free geocoding service.</small>
        </> : <div className="grid g3"><div><label>Latitude</label><input value={lat} onChange={e => setLat(e.target.value)} /></div><div><label>Longitude (east +)</label><input value={lon} onChange={e => setLon(e.target.value)} /></div>
          <div><label>Time zone</label><select value={zone} onChange={e => setZone(e.target.value)}><option value="">Select…</option>{zones.map(z => <option key={z}>{z}</option>)}</select></div></div>}
        <p><button className="btn ghost" onClick={() => setManual(!manual)}>{manual ? 'Use place search' : 'Enter coordinates manually'}</button></p>
        <h3>Preferences</h3>
        <div className="grid g3">
          <div><label>Tradition</label><select value={prefs.tradition} onChange={e => setPrefs({ ...prefs, tradition: e.target.value as any })}><option value="both">Both</option><option value="vedic">Vedic</option><option value="western">Western</option></select></div>
          <div><label>Reading style</label><select value={prefs.style} onChange={e => setPrefs({ ...prefs, style: e.target.value as any })}><option>simple</option><option>balanced</option><option>detailed</option></select></div>
          <div><label>Focus</label><select value={prefs.focus} onChange={e => setPrefs({ ...prefs, focus: e.target.value })}>{['general','personality','relationships','career','personal growth'].map(f => <option key={f}>{f}</option>)}</select></div>
        </div>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 18 }}><input type="checkbox" style={{ width: 'auto' }} checked={consent} onChange={e => setConsent(e.target.checked)} />I consent to storing this birth data on this device{own ? '' : ', and the person it belongs to has agreed'}.</label>
        {err && <div className="notice" role="alert" style={{ borderColor: '#d4768a' }}>{err}</div>}
        <p><button className="btn" onClick={save}>Save and continue</button></p>
      </div>
    </div>
  )
}
