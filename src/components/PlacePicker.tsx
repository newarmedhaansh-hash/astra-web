import { useEffect, useState } from 'react'
import { searchPlaces, Place } from '../lib/geo'
export default function PlacePicker({ value, onPick }: { value: Place | null; onPick: (p: Place | null) => void }) {
  const [q, setQ] = useState(''); const [list, setList] = useState<Place[]>([]); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  useEffect(() => {
    if (value || q.trim().length < 2) { setList([]); return }
    const ac = new AbortController(); setBusy(true); setErr('')
    const t = setTimeout(() => searchPlaces(q, ac.signal).then(setList).catch(e => e.name !== 'AbortError' && setErr(e.message)).finally(() => setBusy(false)), 350)
    return () => { clearTimeout(t); ac.abort() }
  }, [q, value])
  return <div><input value={value ? `${value.name}, ${value.country}` : q} onChange={e => { onPick(null); setQ(e.target.value) }} placeholder="Search a city…" />
    {busy && <div className="skel" />}{err && <div className="notice">{err}</div>}
    {list.map((p, i) => <button key={i} type="button" className="btn ghost" style={{ display: 'block', width: '100%', textAlign: 'left', marginTop: 6 }} onClick={() => onPick(p)}>{p.name}{p.admin ? ', ' + p.admin : ''}, {p.country} <small>· {p.lat.toFixed(2)}, {p.lon.toFixed(2)} · {p.zone}</small></button>)}</div>
}
