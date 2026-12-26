import { useEffect, useRef, useState, PointerEvent as PE } from 'react'
import { useStore, update, uid, PalmReading, Pt } from '../lib/store'
import { LINES, MOUNTS, SHAPES, HANDS } from '../lib/palm'
import { detectHand, mountPositions, HandInfo } from '../lib/hand'
import { putPhoto, getPhoto, deletePhoto, clearPhotos } from '../lib/photos'
import { Disclaimer } from '../components/ui'
import { AIWrite } from '../components/AI'

type Lines = PalmReading['lines']
function qualityCheck(c: HTMLCanvasElement) {
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data; const gray = new Float32Array(c.width * c.height); let sum = 0
  for (let i = 0; i < gray.length; i++) { gray[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]; sum += gray[i] }
  const mean = sum / gray.length; let lap = 0, n = 0; const W = c.width
  for (let y = 1; y < c.height - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; const l = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - W] - gray[i + W]; lap += l * l; n++ }
  const out: string[] = []
  if (Math.min(c.width, c.height) < 500) out.push('Resolution is low; use a photo at least 500 pixels on the short side.')
  if (mean < 70) out.push('The image is too dark; use brighter, even light.')
  if (mean > 225) out.push('The image is overexposed.')
  if (lap / n < 40) out.push('The image looks blurry; hold steady and focus on the palm.')
  return out
}
export function Overlay({ src, lines, mounts, onTap }: { src: string; lines: Lines; mounts?: Record<string, Pt>; onTap?: (p: Pt) => void }) {
  const tap = (e: PE<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); onTap?.({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }) }
  return <div style={{ position: 'relative', maxWidth: 460, cursor: onTap ? 'crosshair' : 'default', touchAction: 'manipulation' }} onPointerDown={tap}>
    <img src={src} alt="Your palm" style={{ width: '100%', display: 'block', borderRadius: 12 }} draggable={false} />
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
      {Object.entries(lines).map(([k, l]) => <g key={k}><polyline points={l.points.map(p => `${p.x * 100},${p.y * 100}`).join(' ')} fill="none" stroke={LINES[k].color} strokeWidth="3" vectorEffect="non-scaling-stroke" />{l.points.map((p, i) => <circle key={i} cx={p.x * 100} cy={p.y * 100} r="0.8" fill={LINES[k].color} />)}</g>)}
    </svg>
    {mounts && Object.entries(mounts).map(([k, p]) => <span key={k} className="mount" style={{ left: p.x * 100 + '%', top: p.y * 100 + '%' }}>{k}</span>)}
  </div>
}
export function summarise(r: PalmReading) {
  const out = [`${r.hand === 'left' ? 'Left' : 'Right'} hand.`]
  if (r.shape) out.push(`Palm type ${r.shape}: ${SHAPES[r.shape]}`)
  for (const [k, l] of Object.entries(r.lines)) { const t = LINES[k]; out.push(`${k} line (${t.theme.toLowerCase()}): ${l.length} — ${t[l.length as 'long']}; ${l.curve} — ${t[l.curve as 'curved']}; ${l.depth} — ${t[l.depth as 'clear']}.`) }
  for (const [k, v] of Object.entries(r.mounts)) if (v !== 'not rated') out.push(`Mount of ${k}, ${v}: associated with ${MOUNTS[k]}; ${v === 'prominent' ? 'this theme is traditionally read as strong' : v === 'flat' ? 'this theme is traditionally read as quieter' : 'read as balanced'}.`)
  return out
}

export default function Palm() {
  const st = useStore()
  const [hand, setHand] = useState<'left' | 'right'>('right'); const [consent, setConsent] = useState(false)
  const [img, setImg] = useState<string>(''); const [stage, setStage] = useState<'pick' | 'adjust' | 'trace' | 'report'>('pick')
  const [crop, setCrop] = useState({ l: 0, t: 0, r: 0, b: 0 }); const [rot, setRot] = useState(0)
  const [notes, setNotes] = useState<string[]>([]); const [info, setInfo] = useState<HandInfo | null>(null); const [busy, setBusy] = useState(''); const [shape, setShape] = useState('')
  const [lines, setLines] = useState<Lines>({}); const [active, setActive] = useState('Heart'); const [mounts, setMounts] = useState<Record<string, string>>({}); const [note, setNote] = useState('')
  const [keep, setKeep] = useState(false); const [savedId, setSavedId] = useState(''); const [photo, setPhoto] = useState(''); const [camera, setCamera] = useState(false); const [showMounts, setShowMounts] = useState(true)
  const source = useRef<HTMLImageElement | null>(null); const preview = useRef<HTMLCanvasElement>(null); const video = useRef<HTMLVideoElement>(null)

  function open(src: string) { const i = new Image(); i.onload = () => { source.current = i; setCrop({ l: 0, t: 0, r: 0, b: 0 }); setRot(0); setStage('adjust') }; i.onerror = () => setNotes(['That file could not be read as an image.']); i.src = src }
  function pick(f?: File) {
    setNotes([])
    if (!f) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || f.size > 15e6) return setNotes(['Use a JPEG, PNG or WebP image under 15 MB.'])
    const u = URL.createObjectURL(f); open(u)
  }
  // redraw the adjusted image
  useEffect(() => {
    const i = source.current, c = preview.current
    if (stage !== 'adjust' || !i || !c) return
    const sx = (i.width * crop.l) / 100, sy = (i.height * crop.t) / 100, sw = i.width - sx - (i.width * crop.r) / 100, sh = i.height - sy - (i.height * crop.b) / 100
    const s = Math.min(1, 1000 / Math.max(sw, sh)), w = Math.round(sw * s), h = Math.round(sh * s), turned = rot % 180 !== 0
    c.width = turned ? h : w; c.height = turned ? w : h
    const g = c.getContext('2d')!; g.translate(c.width / 2, c.height / 2); g.rotate((rot * Math.PI) / 180); g.drawImage(i, sx, sy, sw, sh, -w / 2, -h / 2, w, h)
  }, [stage, crop, rot])

  async function startCamera() {
    try { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } }); setCamera(true); setTimeout(() => { if (video.current) { video.current.srcObject = s; void video.current.play() } }) }
    catch { setNotes(['The camera could not be opened. Allow camera access, or upload a photo instead.']) }
  }
  function stopCamera() { (video.current?.srcObject as MediaStream | null)?.getTracks().forEach(t => t.stop()); setCamera(false) }
  useEffect(() => () => { (video.current?.srcObject as MediaStream | null)?.getTracks().forEach(t => t.stop()) }, [])
  function capture() { const v = video.current!; const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d')!.drawImage(v, 0, 0); stopCamera(); open(c.toDataURL('image/jpeg', 0.92)) }

  async function analyse() {
    const c = preview.current!
    const q = qualityCheck(c); setBusy('Looking for your hand… (the first time downloads a small detector)'); let h: HandInfo | null = null
    try { h = await detectHand(c); if (!h) q.push('No hand was detected. Show the whole open palm, fingers spread slightly, on a plain background.') }
    catch { q.push('The hand detector could not be loaded (check your connection). You can still trace lines and choose a palm type yourself.') }
    setBusy(''); setNotes(q); setInfo(h); setShape(h?.shape ?? ''); setImg(c.toDataURL('image/jpeg', 0.85)); setLines({}); setMounts({}); setSavedId(''); setStage('trace')
  }
  const add = (pt: Pt) => setLines(l => ({ ...l, [active]: { ...(l[active] ?? { length: 'long', curve: 'curved', depth: 'clear' }), points: [...(l[active]?.points ?? []), pt] } }))
  const traced = Object.fromEntries(Object.entries(lines).filter(([, l]) => l.points.length >= 2)) as Lines
  const reading: PalmReading = { id: savedId || 'draft', date: new Date().toISOString(), hand, shape, lines: traced, mounts, hasPhoto: keep, note }
  const text = summarise(reading)
  async function save() {
    const id = uid()
    try { if (keep) await putPhoto(id, img) } catch { return setNotes(['The photo could not be stored. Untick photo storage to save the reading only.']) }
    update(s => ({ ...s, palms: [{ ...reading, id, hasPhoto: keep }, ...s.palms] })); setSavedId(id)
  }
  const [compare, setCompare] = useState<string[]>([])
  const toggle = (id: string) => setCompare(c => c.includes(id) ? c.filter(x => x !== id) : [...c.slice(-1), id])
  const chosen = st.palms.filter(p => compare.includes(p.id))
  async function view(p: PalmReading) { setPhoto(p.hasPhoto ? (await getPhoto(p.id)) ?? '' : '') }

  return (
    <div className="page"><h1>Palm reading</h1>
      <div className="notice">ASTRA detects your hand and its proportions on your device. It does <b>not</b> detect palm lines automatically: you trace the lines you can see, and the reading uses only those.</div>
      {stage === 'pick' && <div className="panel"><h3>1. Take or upload a photo</h3><p className="muted">Open palm, fingers visible, plain background, bright even light, whole palm in frame, sharp focus.</p>
        <div className="row"><label style={{ margin: 0 }}>Hand</label><div className="seg">{(['left', 'right'] as const).map(h => <button key={h} className={hand === h ? 'on' : ''} onClick={() => setHand(h)}>{h === 'left' ? 'Left' : 'Right'}</button>)}</div></div><p className="faint">{HANDS}</p>
        <label style={{ display: 'flex', gap: 8 }}><input type="checkbox" style={{ width: 'auto' }} checked={consent} onChange={e => setConsent(e.target.checked)} />I consent to this photo being analysed on this device. It is not uploaded.</label>
        <div className="row" style={{ marginTop: 10 }}><input type="file" accept="image/jpeg,image/png,image/webp" disabled={!consent} style={{ maxWidth: 320 }} onChange={e => pick(e.target.files?.[0])} /><button className="btn ghost" disabled={!consent} onClick={startCamera}>Use camera</button></div>
        {camera && <div style={{ marginTop: 10 }}><video ref={video} playsInline muted style={{ maxWidth: '100%', borderRadius: 12 }} /><div className="row"><button className="btn" onClick={capture}>Capture</button><button className="btn ghost" onClick={stopCamera}>Cancel</button></div></div>}
        {notes.map(n => <div key={n} className="notice">{n}</div>)}</div>}
      {stage === 'adjust' && <div className="panel"><h3>2. Crop and rotate</h3><div className="grid g2"><canvas ref={preview} style={{ maxWidth: '100%', borderRadius: 12 }} />
        <div>{(['l', 'r', 't', 'b'] as const).map(k => <div key={k}><label>Crop {{ l: 'left', r: 'right', t: 'top', b: 'bottom' }[k]} ({crop[k]}%)</label><input type="range" min={0} max={40} value={crop[k]} onChange={e => setCrop({ ...crop, [k]: +e.target.value })} /></div>)}
          <div className="row" style={{ marginTop: 10 }}><button className="btn ghost" onClick={() => setRot((rot + 90) % 360)}>Rotate 90°</button><button className="btn" disabled={!!busy} onClick={analyse}>Analyse</button><button className="btn ghost" onClick={() => setStage('pick')}>Retake</button></div>{busy && <p className="muted">{busy}</p>}</div></div></div>}
      {(stage === 'trace' || stage === 'report') && <div className="panel"><h3>{stage === 'trace' ? '3. Trace and confirm' : 'Your palm report'}</h3>
        {notes.map(n => <div key={n} className="notice">{n}</div>)}
        <div className="grid g2"><Overlay src={img} lines={lines} mounts={showMounts && info ? mountPositions(info.points) : undefined} onTap={stage === 'trace' ? add : undefined} />
          {stage === 'trace' ? <div>
            <p className="muted">Choose a line, then tap along it on the photo (at least 2 points). Skip lines you can't see.</p>
            <div className="row">{Object.keys(LINES).map(k => <button key={k} className="btn ghost" style={{ borderColor: active === k ? LINES[k].color : undefined, color: LINES[k].color }} onClick={() => setActive(k)}>{k}{traced[k] ? ' ✓' : ''}</button>)}</div>
            <p className="faint">{LINES[active].where}</p>
            {lines[active] && <><div className="row">{([['length', ['long', 'short']], ['curve', ['curved', 'straight']], ['depth', ['clear', 'faint']]] as const).map(([key, opts]) => <select key={key} style={{ width: 'auto' }} value={lines[active][key]} onChange={e => setLines({ ...lines, [active]: { ...lines[active], [key]: e.target.value } })}>{opts.map(o => <option key={o}>{o}</option>)}</select>)}
              <button className="btn ghost" onClick={() => setLines({ ...lines, [active]: { ...lines[active], points: lines[active].points.slice(0, -1) } })}>Undo point</button></div></>}
            <label>Palm type {info && <small className="faint">(estimated from joint positions: width/length {info.palmRatio.toFixed(2)}, finger/palm {info.fingerRatio.toFixed(2)}, index/ring {info.indexToRing.toFixed(2)})</small>}</label>
            <select value={shape} onChange={e => setShape(e.target.value)}><option value="">Not sure</option>{Object.keys(SHAPES).map(s => <option key={s}>{s}</option>)}</select>
            <label style={{ display: 'flex', gap: 8 }}><input type="checkbox" style={{ width: 'auto' }} checked={showMounts} onChange={e => setShowMounts(e.target.checked)} />Show approximate mount positions</label>
            <details><summary>Rate the mounts (optional; a flat photo can't show height)</summary>{Object.keys(MOUNTS).map(m => <div key={m} className="row" style={{ justifyContent: 'space-between', marginTop: 4 }}><span>{m}</span><select style={{ width: 'auto' }} value={mounts[m] ?? 'not rated'} onChange={e => setMounts({ ...mounts, [m]: e.target.value })}>{['not rated', 'flat', 'average', 'prominent'].map(o => <option key={o}>{o}</option>)}</select></div>)}</details>
            <p><button className="btn" disabled={!Object.keys(traced).length && !shape} onClick={() => setStage('report')}>Create report</button> <button className="btn ghost" onClick={() => setStage('pick')}>Retake</button></p>
          </div> : <div>{text.map((t, i) => <p key={i}>{t}</p>)}<b>Reflection</b>{Object.keys(traced).map(k => <p key={k} className="muted">{LINES[k].question}</p>)}
            <label>Your note</label><textarea rows={2} value={note} onChange={e => setNote(e.target.value)} disabled={!!savedId} />
            <label style={{ display: 'flex', gap: 8 }}><input type="checkbox" style={{ width: 'auto' }} checked={keep} disabled={!!savedId} onChange={e => setKeep(e.target.checked)} />Also keep the photo on this device (optional)</label>
            <div className="row"><button className="btn" disabled={!!savedId} onClick={save}>{savedId ? 'Saved' : 'Save reading'}</button><button className="btn ghost" onClick={() => setStage('trace')}>Edit tracing</button><button className="btn ghost" onClick={() => { setStage('pick'); setImg('') }}>New reading</button></div>
            <AIWrite label="Summarise with AI" title="Palm reading summary" context={'PALM READING DATA (traced by the user):\n' + text.join('\n')} task="Write a warm summary of this palm reading in under 180 words using only the data. Say palmistry is traditional and not a prediction." /></div>}</div></div>}
      <div className="panel"><h3>History</h3>{!st.palms.length && <p className="muted">No saved readings yet. Tick two readings to compare them.</p>}
        {st.palms.map(p => <div key={p.id} className="row" style={{ marginBottom: 6 }}><input type="checkbox" style={{ width: 'auto' }} aria-label="Compare" checked={compare.includes(p.id)} onChange={() => toggle(p.id)} /><span>{new Date(p.date).toLocaleDateString()} · {p.hand} hand · {Object.keys(p.lines).join(', ') || 'no lines'}</span>
          {p.hasPhoto && <button className="btn ghost" onClick={() => view(p)}>View photo</button>}<button className="btn ghost" onClick={() => { void deletePhoto(p.id); setPhoto(''); update(s => ({ ...s, palms: s.palms.filter(x => x.id !== p.id) })) }}>Delete</button></div>)}
        {photo && <div style={{ marginTop: 8 }}><img src={photo} alt="Saved palm" style={{ maxWidth: 300, borderRadius: 12 }} /><br /><button className="btn ghost" onClick={() => setPhoto('')}>Hide</button></div>}
        {chosen.length === 2 && <div className="grid g2">{chosen.map(c => <div key={c.id} className="notice"><b>{new Date(c.date).toLocaleDateString()}</b>{summarise(c).map((t, i) => <p key={i}>{t}</p>)}{c.note && <p><i>{c.note}</i></p>}</div>)}</div>}
        {st.palms.some(p => p.hasPhoto) && <button className="btn danger" onClick={() => { if (confirm('Delete all stored palm photos? Readings are kept.')) { void clearPhotos(); setPhoto(''); update(s => ({ ...s, palms: s.palms.map(p => ({ ...p, hasPhoto: false })) })) } }}>Delete all stored photos</button>}</div>
      <Disclaimer /></div>
  )
}
