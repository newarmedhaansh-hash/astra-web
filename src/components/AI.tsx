import { ReactNode, useRef, useState } from 'react'
import { useAI, loadModel, generate, MODEL_SIZE } from '../lib/ai'
import { systemMessage } from '../lib/ground'
import { useStore, saveReading } from '../lib/store'

/** Shows the download / unsupported panel until the model is ready. */
export function AIGate({ compact }: { compact?: boolean }) {
  const ai = useAI()
  if (ai.status === 'ready' || ai.status === 'checking') return null
  if (ai.status === 'unsupported') return <div className="notice">This browser can't run the AI (it needs WebGPU). Try an up-to-date Chrome or Edge, or Safari 26 or later. Everything else works normally.</div>
  return <div className={compact ? '' : 'panel setup'}>
    {!compact && <h3>Free AI that runs on your device</h3>}
    <p className="muted">One download of {MODEL_SIZE} over your connection (use Wi‑Fi). It is then cached, and your chart and questions stay on this device.</p>
    <button className="btn" disabled={ai.status === 'loading'} onClick={() => void loadModel()}>{ai.status === 'loading' ? 'Loading…' : 'Download / load the AI'}</button>
    {ai.status === 'loading' && <><progress value={ai.progress} max={1} style={{ width: '100%' }} /><small className="muted">{ai.note}</small></>}
    {ai.error && <div className="notice" role="alert">{ai.error}</div>}
  </div>
}

/** A button that asks the local model to write about already-calculated data. */
export function AIWrite({ label, task, context, title, extra }: { label: string; task: string; context: string; title: string; extra?: ReactNode }) {
  const ai = useAI(); const st = useStore()
  const [open, setOpen] = useState(false); const [text, setText] = useState(''); const [err, setErr] = useState(''); const [running, setRunning] = useState(false); const [saved, setSaved] = useState(false)
  const ac = useRef<AbortController | null>(null)
  async function run() {
    setOpen(true); setErr(''); setText(''); setSaved(false)
    if (ai.status !== 'ready') return
    setRunning(true); ac.current = new AbortController()
    try { await generate([{ role: 'system', content: systemMessage(context, st.prefs) }, { role: 'user', content: task }], setText, ac.current.signal) }
    catch (e: any) { setErr(e.message) }
    setRunning(false)
  }
  return <div style={{ marginTop: 10 }}>
    <div className="row"><button className="btn ghost" disabled={running || ai.status === 'unsupported'} onClick={run}>✧ {label}</button>
      {running && <button className="btn ghost" onClick={() => ac.current?.abort()}>Stop</button>}
      {text && !running && <button className="btn ghost" disabled={saved} onClick={() => { saveReading('AI', title, text); setSaved(true) }}>{saved ? 'Saved' : 'Save'}</button>}{extra}</div>
    {open && ai.status !== 'ready' && <AIGate compact />}
    {(text || running) && <div className="notice" style={{ whiteSpace: 'pre-wrap' }}>{text || 'Writing…'}<br /><small className="faint">AI-written from your calculated data. It can make mistakes. Built with Llama.</small></div>}
    {err && <div className="notice" role="alert">{err}</div>}
  </div>
}
