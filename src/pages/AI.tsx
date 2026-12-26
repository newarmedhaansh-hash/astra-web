import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore, activeProfile, update, uid, Chat } from '../lib/store'
import { chat, loadConfig, saveConfig, ollamaModels, LLMConfig, Msg } from '../lib/llm'
import { BROWSER_MODELS, hasWebGPU, loadModel, isLoaded } from '../lib/webllm'
import { groundContext, contextText, SYSTEM_PROMPT } from '../lib/ground'
import { NeedProfile, Disclaimer } from '../components/ui'

const SUGGEST = ['What does my Moon sign mean?', 'What is my current Mahadasha and Antardasha?', 'Explain my Venus placement.', 'Compare my Vedic and Western charts.', 'What do today\'s transits suggest for reflection?', 'What does my Life Path number mean?']
export default function AI() {
  const st = useStore(); const p = activeProfile(st)
  const [cfg, setCfg] = useState<LLMConfig>(loadConfig); const [models, setModels] = useState<string[] | null | undefined>(undefined)
  const [cid, setCid] = useState<string>(st.chats[0]?.id ?? ''); const [input, setInput] = useState(''); const [live, setLive] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const [consent, setConsent] = useState(true); const [showCtx, setShowCtx] = useState(false); const ac = useRef<AbortController | null>(null); const end = useRef<HTMLDivElement>(null)
  useEffect(() => { if (cfg.provider === 'ollama') ollamaModels().then(setModels); else setModels(undefined) }, [cfg.provider])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [live, cid, st.chats])
  const ctx = useMemo(() => p ? groundContext(p, st.prefs.houseSystem) : null, [p, st.prefs.houseSystem])
  const cur = st.chats.find(c => c.id === cid)
  const [gpu, setGpu] = useState<boolean | undefined>(undefined); const [prog, setProg] = useState<{ text: string; f: number } | null>(null); const [, setReady] = useState(0)
  useEffect(() => { hasWebGPU().then(setGpu) }, [])
  if (!p || !ctx) return <div className="page"><h1>AI Astrologer</h1><NeedProfile /></div>
  const patch = (c: Partial<LLMConfig>) => { const n = { ...cfg, ...c }; setCfg(n); saveConfig(n) }

  async function send(text: string) {
    if (!text.trim() || busy) return
    if (cfg.provider === 'browser' && !isLoaded(cfg.model)) { setErr('Download or load the AI model first (button above).'); return }
    setErr(''); setInput('')
    let id = cid
    if (!cur) { id = uid(); setCid(id); update(s => ({ ...s, chats: [{ id, title: text.slice(0, 48), messages: [] }, ...s.chats] })) }
    const prior = (cur?.messages ?? []).slice(-6)
    update(s => ({ ...s, chats: s.chats.map(c => c.id === id ? { ...c, messages: [...c.messages, { role: 'user', content: text }] } : c) }))
    const sys = SYSTEM_PROMPT + `\nUser preferences: tradition=${st.prefs.tradition}, style=${st.prefs.style}, focus=${st.prefs.focus}.` + (consent ? `\n\nCONTEXT (verified calculations):\n${contextText(ctx!)}` : '\n\n(The user has not shared chart data; answer generally and say so.)')
    const msgs: Msg[] = [{ role: 'system', content: sys }, ...prior, { role: 'user', content: text }]
    setBusy(true); setLive(''); ac.current = new AbortController()
    try {
      const full = await chat(cfg, msgs, t => setLive(x => x + t), ac.current.signal)
      update(s => ({ ...s, chats: s.chats.map(c => c.id === id ? { ...c, messages: [...c.messages, { role: 'assistant', content: full }] } : c) }))
    } catch (e: any) { if (e.name !== 'AbortError') setErr(e.message === 'Failed to fetch' ? 'Could not reach the model. Is Ollama running?' : e.message) }
    setBusy(false); setLive('')
  }
  async function download() {
    setErr(''); setProg({ text: 'Starting…', f: 0 })
    try { await loadModel(cfg.model, (text, f) => setProg({ text, f })); setReady(n => n + 1) }
    catch (e: any) { setErr('Could not load the model: ' + e.message) }
    setProg(null)
  }
  const needsModel = cfg.provider === 'browser' && !isLoaded(cfg.model)
  const notReady = cfg.provider === 'ollama' && models === null
  const missing = cfg.provider === 'ollama' && Array.isArray(models) && !models.includes(cfg.model)
  return (
    <div className="page"><h1>AI Astrologer</h1>
      <div className="notice">The model only <b>interprets</b> chart data calculated by ASTRA's ephemeris; it does not calculate. It can still make mistakes — treat it as a reflective guide, not an authority.</div>
      {needsModel && <div className="panel setup">
        {gpu === false ? <><span className="pill warn">Not supported here</span><h3>This browser can't run the AI</h3><p>It needs WebGPU. Try an up-to-date Chrome or Edge, or Safari 26 or later. The rest of ASTRA works normally.</p></> : <>
          <h3>Free AI that runs on your device</h3><p className="muted">One download over your internet connection (use Wi‑Fi), then it is cached and your chart and questions stay on this device.</p>
          <div className="row"><select style={{ width: 'auto', maxWidth: '100%' }} disabled={!!prog} value={cfg.model} onChange={e => patch({ model: e.target.value })}>{BROWSER_MODELS.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}</select>
            <button className="btn" disabled={!!prog || !gpu} onClick={download}>{prog ? 'Loading…' : 'Download / load model'}</button></div>
          {prog && <><progress value={prog.f} max={1} style={{ width: '100%' }} /><small className="muted">{prog.text}</small></>}</>}
      </div>}
      {notReady && <div className="panel setup"><span className="pill warn">Free local AI not detected</span><h3>Set up Ollama (free, runs on your computer)</h3>
        <p>Install from <a href="https://ollama.com/download" target="_blank" rel="noreferrer">ollama.com/download</a>, then run:</p><pre>ollama pull {cfg.model}{'\n'}ollama serve</pre><p className="muted">Needs ~2 GB disk for the default small model. Your chart data never leaves your machine. This page uses the dev server's proxy, so run via <code>npm run dev</code>. <button className="btn ghost" onClick={() => ollamaModels().then(setModels)}>Check again</button></p></div>}
      {missing && <div className="notice">Model <code>{cfg.model}</code> isn't installed. Run <code>ollama pull {cfg.model}</code> or choose: {(models as string[]).map(m => <button key={m} className="btn ghost" style={{ margin: 2 }} onClick={() => patch({ model: m })}>{m}</button>)}</div>}
      <div className="panel"><h3>Your verified chart facts</h3><p className="muted" style={{ whiteSpace: 'pre-line' }}>{contextText(ctx).split('DETAILS:')[0].replace('KEY FACTS (copy these exactly):\n', '')}</p><small className="faint">Calculated by ASTRA. If the AI says something different, these are right.</small></div>
      <details className="panel"><summary>AI settings</summary><div className="grid g3">
        <div><label>Provider</label><select value={cfg.provider} onChange={e => { const v = e.target.value as LLMConfig['provider']; patch({ provider: v, model: v === 'browser' ? BROWSER_MODELS[0].id : v === 'ollama' ? 'llama3.2:3b' : '' }) }}><option value="browser">In this browser (free)</option>{import.meta.env.DEV && <option value="ollama">Ollama (local dev)</option>}<option value="openai">OpenAI-compatible endpoint</option></select></div>
        <div><label>Model</label><input value={cfg.model} onChange={e => patch({ model: e.target.value })} /></div>
        {cfg.provider === 'openai' && <><div><label>Base URL (e.g. …/v1)</label><input value={cfg.baseUrl} onChange={e => patch({ baseUrl: e.target.value })} /></div><div><label>API key</label><input type="password" value={cfg.apiKey} onChange={e => patch({ apiKey: e.target.value })} /></div></>}</div>
        {cfg.provider === 'openai' && <p className="faint">Your key is stored in this browser only and sent only to that endpoint. Use a free-tier key; requests go straight from your browser (the provider must allow CORS), and your chart summary is sent to that provider.</p>}
        <label style={{ display: 'flex', gap: 8 }}><input type="checkbox" style={{ width: 'auto' }} checked={consent} onChange={e => setConsent(e.target.checked)} />Let the assistant use my saved birth chart</label>
        <p><button className="btn ghost" onClick={() => setShowCtx(!showCtx)}>{showCtx ? 'Hide' : 'Show'} exactly what is shared</button></p>{showCtx && <pre>{contextText(ctx)}</pre>}</details>
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,220px) 1fr' }}>
        <div className="panel"><button className="btn" style={{ width: '100%' }} onClick={() => { setCid(''); setLive('') }}>+ New conversation</button>
          {st.chats.map(c => <div key={c.id} style={{ marginTop: 8 }}><button className={'btn ghost'} style={{ width: '100%', textAlign: 'left', borderColor: c.id === cid ? 'var(--gold)' : undefined }} onClick={() => setCid(c.id)}>{c.title}</button>
            {c.id === cid && <small><a href="#/ai" onClick={e => { e.preventDefault(); update(s => ({ ...s, chats: s.chats.filter(x => x.id !== c.id) })); setCid('') }}>delete</a></small>}</div>)}</div>
        <div className="panel" style={{ minHeight: 360 }}>
          {!cur && !busy && <><p className="muted">Ask anything about your chart. Try:</p><div className="row">{SUGGEST.map(s => <button key={s} className="btn ghost" onClick={() => send(s)}>{s}</button>)}</div></>}
          {cur?.messages.map((m, i) => <div key={i} style={{ margin: '12px 0', textAlign: m.role === 'user' ? 'right' : 'left' }}><div style={{ display: 'inline-block', maxWidth: '88%', textAlign: 'left', whiteSpace: 'pre-wrap', padding: '10px 14px', borderRadius: 14, background: m.role === 'user' ? 'rgba(118,85,183,.35)' : 'rgba(255,255,255,.05)', border: '1px solid var(--line)' }}>{m.content}</div></div>)}
          {busy && <div style={{ margin: '12px 0' }}><div style={{ display: 'inline-block', whiteSpace: 'pre-wrap', padding: '10px 14px', borderRadius: 14, background: 'rgba(255,255,255,.05)', border: '1px solid var(--line)' }}>{live || '✦ Consulting your chart…'}</div></div>}
          {err && <div className="notice" role="alert" style={{ borderColor: '#d4768a' }}>{err}</div>}<div ref={end} />
          <form onSubmit={e => { e.preventDefault(); send(input) }} className="row" style={{ marginTop: 12 }}><input style={{ flex: 1 }} value={input} onChange={e => setInput(e.target.value)} placeholder="Ask about your chart…" />
            {busy ? <button type="button" className="btn ghost" onClick={() => ac.current?.abort()}>Stop</button> : <button className="btn" disabled={!input.trim()}>Send</button>}</form></div></div>
      <p className="faint">Built with Llama.</p><Disclaimer /></div>
  )
}
type _ = Chat
