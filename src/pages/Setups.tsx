import { useRef, useState } from 'react'
import { useStore, activeProfile } from '../lib/store'
import { westernChart, vedicChart, findAspects } from '../lib/astro/charts'
import { SIGNS } from '../lib/astro/core'
import { Setup, Disclaimer, NeedProfile } from '../components/ui'
import { aspectText } from '../lib/interp'

export function Palm() {
  const [info, setInfo] = useState<string[]>([]); const [url, setUrl] = useState(''); const cv = useRef<HTMLCanvasElement>(null)
  function check(f: File) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || f.size > 8e6) return setInfo(['Use a JPEG/PNG/WebP under 8 MB.'])
    const u = URL.createObjectURL(f); setUrl(u); const img = new Image(); img.onload = () => {
      const c = cv.current!, s = Math.min(1, 480 / img.width); c.width = img.width * s; c.height = img.height * s; const g = c.getContext('2d')!; g.drawImage(img, 0, 0, c.width, c.height)
      const d = g.getImageData(0, 0, c.width, c.height).data; const gray: number[] = []; let sum = 0
      for (let i = 0; i < d.length; i += 4) { const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; gray.push(y); sum += y }
      const mean = sum / gray.length; let lap = 0, n = 0; const W = c.width
      for (let y = 1; y < c.height - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; const l = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - W] - gray[i + W]; lap += l * l; n++ }
      const sharp = lap / n; const msgs: string[] = []
      if (img.width < 600 || img.height < 600) msgs.push('Resolution is low — use at least 600×600.')
      if (mean < 70) msgs.push('Image is too dark — use brighter, even lighting.'); if (mean > 220) msgs.push('Image is overexposed.')
      if (sharp < 60) msgs.push('Image looks blurry — hold steady and tap to focus.')
      setInfo(msgs.length ? msgs : ['Quality checks passed (resolution, brightness, sharpness). These are heuristics; they run on your device only.'])
    }; img.src = u
  }
  return <div className="page"><h1>Palm reading</h1><div className="notice">Photo tips: open palm, fingers visible, plain background, bright even light, whole palm in frame, sharp focus.</div>
    <div className="panel"><input type="file" accept="image/*" capture="environment" onChange={e => e.target.files?.[0] && check(e.target.files[0])} />
      {url && <div className="row" style={{ alignItems: 'flex-start', marginTop: 12 }}><img src={url} alt="Your palm" style={{ maxWidth: 260, borderRadius: 12 }} /><div>{info.map((m, i) => <div key={i} className="notice">{m}</div>)}</div></div>}<canvas ref={cv} style={{ display: 'none' }} /></div>
    <Setup title="Palm line detection is not available yet"><p>Detecting palm lines needs a trained vision model (e.g. a free open-source segmentation model run on a server or in-browser) plus a verified pipeline. ASTRA will not invent line readings from a photo, so only the on-device quality check above works. The image never leaves your browser.</p></Setup><Disclaimer /></div>
}
export function Compat() {
  const st = useStore(); const [a, setA] = useState(st.profiles[0]?.id ?? ''); const [b, setB] = useState(st.profiles[1]?.id ?? ''); const [ok, setOk] = useState(false)
  if (st.profiles.length < 2) return <div className="page"><h1>Compatibility</h1><div className="panel"><p>Add a second birth profile (with that person's consent) to compare charts.</p><a className="btn" href="#/onboarding">Add profile</a></div></div>
  const pa = st.profiles.find(x => x.id === a), pb = st.profiles.find(x => x.id === b)
  const res = ok && pa && pb && a !== b ? (() => { const wa = westernChart(pa), wb = westernChart(pb); const K = ['Sun', 'Moon', 'Venus', 'Mars', 'Mercury']
    const out = [] as { x: string; y: string; name: string; orb: number }[]
    for (const x of wa.planets.filter(p => K.includes(p.id))) for (const y of wb.planets.filter(p => K.includes(p.id))) { const r = findAspects([{ id: 'a', lon: x.lon }, { id: 'b', lon: y.lon }])[0]; if (r) out.push({ x: x.id, y: y.id, name: r.name, orb: r.orb }) }
    return out.sort((m, n) => m.orb - n.orb) })() : null
  return <div className="page"><h1>Compatibility</h1><p className="muted">Western synastry: aspects between the two people's Sun, Moon, Mercury, Venus and Mars.</p>
    <div className="panel grid g2"><select value={a} onChange={e => setA(e.target.value)}>{st.profiles.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}</select><select value={b} onChange={e => setB(e.target.value)}>{st.profiles.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}</select>
      <label style={{ display: 'flex', gap: 8 }}><input type="checkbox" style={{ width: 'auto' }} checked={ok} onChange={e => setOk(e.target.checked)} />The other person has consented to this analysis.</label></div>
    {res && <div className="panel"><h3>Cross-chart aspects</h3><table><tbody>{res.map((r, i) => <tr key={i}><td>{pa!.label}'s {r.x} {r.name} {pb!.label}'s {r.y}</td><td>{r.orb}°</td><td className="muted">{aspectText(r.x, r.y, r.name)}</td></tr>)}</tbody></table><p className="faint">No score is given: compatibility is not a measurable quantity.</p></div>}
    <Setup title="Not yet implemented"><p>Vedic Ashtakoota/Guna Milan, composite charts and Numerology compatibility are planned.</p></Setup></div>
}
export function Plans() {
  return <div className="page"><h1>Plans &amp; admin</h1><div className="panel"><h3>ASTRA is currently completely free</h3><p>Everything that works today runs on your device at no cost, with no accounts or payments.</p></div>
    <Setup title="Subscriptions and admin dashboard" env={['STRIPE_SECRET_KEY=…  # or RAZORPAY_KEY_SECRET', 'VITE_SUPABASE_URL=…', 'VITE_SUPABASE_ANON_KEY=…']}><p>Paid tiers require server-side enforcement (Supabase RLS + a payment webhook) and an admin role. None of that exists in a local-only app, so it is deliberately not faked. The free/paid tiers in the spec are roadmap items for Phase 5.</p></Setup></div>
}
