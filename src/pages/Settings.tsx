import { useStore, update, exportData, deleteAllData } from '../lib/store'
import { Setup } from '../components/ui'
export default function Settings() {
  const st = useStore()
  const dl = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([exportData()], { type: 'application/json' })); a.download = 'astra-data.json'; a.click() }
  return (
    <div className="page"><h1>Profile &amp; settings</h1>
      <div className="panel"><h3>Birth profiles</h3>{st.profiles.map(p => <p key={p.id}><b>{p.label}</b> {p.own && <span className="pill">me</span>} · {p.year}-{p.month}-{p.day} · {p.place} <button className="btn ghost" onClick={() => update(s => ({ ...s, profiles: s.profiles.filter(x => x.id !== p.id), activeId: s.activeId === p.id ? undefined : s.activeId }))}>Delete</button></p>)}
        <a className="btn" href="#/onboarding">Add profile</a></div>
      <div className="panel"><h3>Your data</h3><p className="muted">Everything lives in this browser's storage. Nothing is uploaded.</p><div className="row"><button className="btn ghost" onClick={dl}>Export my data (JSON)</button>
        <button className="btn danger" onClick={() => confirm('Permanently delete ALL ASTRA data on this device? This cannot be undone.') && deleteAllData()}>Delete all data</button></div></div>
      <Setup title="Accounts, sync and email verification" env={['VITE_SUPABASE_URL=…', 'VITE_SUPABASE_ANON_KEY=…']}><p>Sign-in, password reset and cross-device sync need a backend. Supabase's free tier covers this; the storage module <code>src/lib/store.ts</code> is the single place to swap in.</p></Setup></div>
  )
}
