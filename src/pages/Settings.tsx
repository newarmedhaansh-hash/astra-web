import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore, update, exportData, deleteAllData, importData, NotifyKey } from '../lib/store'
import { AYANAMSA_LABEL } from '../lib/astro/core'
import { NOTIFY_LABEL } from '../lib/notify'
import { clearPhotos } from '../lib/photos'
import { download } from '../lib/download'

export default function Settings() {
  const st = useStore(); const [msg, setMsg] = useState('')
  const pref = (k: string, v: string) => update(s => ({ ...s, prefs: { ...s.prefs, [k]: v } }))
  const select = (label: string, key: keyof typeof st.prefs, opts: [string, string][]) => <div><label>{label}</label><select value={st.prefs[key]} onChange={e => pref(key, e.target.value)}>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
  async function restore(f?: File) {
    if (!f || !confirm('Replace the data on this device with the backup?')) return
    try { importData(await f.text()); setMsg('Backup restored.') } catch (e: any) { setMsg(e.message) }
  }
  async function allow(k: NotifyKey, on: boolean) {
    update(s => ({ ...s, notify: { ...s.notify, [k]: on } }))
    if (on && typeof Notification !== 'undefined' && Notification.permission === 'default') await Notification.requestPermission()
  }
  return (
    <div className="page"><h1>Profile &amp; settings</h1>
      <div className="panel"><h3>Birth profiles</h3>{st.profiles.map(p => <div key={p.id} className="row" style={{ marginBottom: 8 }}><span><b>{p.label}</b> {p.own && <span className="pill">me</span>} · {p.year}-{p.month}-{p.day} · {p.place}</span><Link className="btn ghost" to={`/onboarding?edit=${p.id}`}>Edit</Link>
        <button className="btn ghost" onClick={() => confirm(`Delete the profile "${p.label}"?`) && update(s => ({ ...s, profiles: s.profiles.filter(x => x.id !== p.id), activeId: s.activeId === p.id ? undefined : s.activeId }))}>Delete</button></div>)}
        <Link className="btn" to="/onboarding">Add profile</Link></div>
      <div className="panel"><h3>Preferences</h3><div className="grid g3">
        {select('Tradition', 'tradition', [['both', 'Both'], ['vedic', 'Vedic'], ['western', 'Western']])}
        {select('Reading style (AI)', 'style', [['simple', 'Simple'], ['balanced', 'Balanced'], ['detailed', 'Detailed']])}
        {select('Focus (AI)', 'focus', ['general', 'personality', 'relationships', 'career', 'personal growth'].map(f => [f, f]))}
        {select('Western house system', 'houseSystem', [['placidus', 'Placidus'], ['whole-sign', 'Whole Sign'], ['equal', 'Equal']])}
        {select('Vedic ayanamsa', 'ayanamsa', Object.entries(AYANAMSA_LABEL))}
        <div><label>Language</label><select disabled><option>English (only language for now)</option></select></div></div></div>
      <div className="panel"><h3>Notifications</h3>{(Object.keys(NOTIFY_LABEL) as NotifyKey[]).map(k => <label key={k} style={{ display: 'flex', gap: 8 }}><input type="checkbox" style={{ width: 'auto' }} checked={!!st.notify[k]} onChange={e => allow(k, e.target.checked)} />{NOTIFY_LABEL[k]}</label>)}
        <p className="faint">Shown inside ASTRA (and in your system tray while it is open, if you allow it). Nothing is sent while the app is closed; for that, add calendar reminders from the Cosmic Calendar.</p></div>
      <div className="panel"><h3>Your data</h3><p className="muted">Everything lives in this browser. To move to another device, export here and import there.</p>
        <div className="row"><button className="btn ghost" onClick={() => download('astra-backup.json', exportData(), 'application/json')}>Export my data</button>
          <label className="btn ghost" style={{ margin: 0 }}>Import backup<input type="file" accept="application/json,.json" hidden onChange={e => { void restore(e.target.files?.[0]); e.target.value = '' }} /></label>
          <button className="btn danger" onClick={() => { if (confirm('Permanently delete ALL ASTRA data on this device? This cannot be undone.')) { void clearPhotos(); localStorage.removeItem('astra.notified'); deleteAllData() } }}>Delete all data</button></div>
        {msg && <div className="notice">{msg}</div>}<p className="faint">Palm photos are not included in the export. <Link to="/about">Privacy policy</Link></p></div></div>
  )
}
