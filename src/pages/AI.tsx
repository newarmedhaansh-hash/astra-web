import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore, activeProfile, update, uid } from '../lib/store'
import { useAI, generate, Msg } from '../lib/ai'
import { contextText, systemMessage, SYSTEM_PROMPT } from '../lib/ground'
import { AIGate } from '../components/AI'
import { NeedProfile, Disclaimer } from '../components/ui'

const SUGGEST = ['What does my Moon sign mean?', 'What is my current Mahadasha and Antardasha?', 'Explain my seventh house.', 'Explain my Venus placement.', 'Compare my Vedic and Western charts.', 'Explain my last tarot reading.', 'What does my Life Path number mean?']
export default function AI() {
  const st = useStore(); const p = activeProfile(st); const ai = useAI()
  const [cid, setCid] = useState<string>(st.chats[0]?.id ?? ''); const [input, setInput] = useState(''); const [live, setLive] = useState(''); const [running, setRunning] = useState(false); const [err, setErr] = useState('')
  const [share, setShare] = useState(true); const [showCtx, setShowCtx] = useState(false); const ac = useRef<AbortController | null>(null); const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [live, cid, st.chats])
  const ctx = useMemo(() => p ? contextText(p, st.prefs, st.tarot[0]) : '', [p, st.prefs, st.tarot])
  const cur = st.chats.find(c => c.id === cid)
  if (!p) return <div className="page"><h1>AI Astrologer</h1><NeedProfile /></div>

  async function send(text: string) {
    if (!text.trim() || running) return
    if (ai.status !== 'ready') { setErr('Load the AI first (button above).'); return }
    setErr(''); setInput('')
    let id = cid
    if (!cur) { id = uid(); setCid(id); update(s => ({ ...s, chats: [{ id, title: text.slice(0, 48), messages: [] }, ...s.chats] })) }
    const prior = (cur?.messages ?? []).slice(-6).map(m => ({ ...m, content: m.content.slice(0, 1500) }))
    update(s => ({ ...s, chats: s.chats.map(c => c.id === id ? { ...c, messages: [...c.messages, { role: 'user', content: text }] } : c) }))
    const sys = share ? systemMessage(ctx, st.prefs) : SYSTEM_PROMPT + '\n\n(The user has not shared chart data; answer generally and say so.)'
    const msgs: Msg[] = [{ role: 'system', content: sys }, ...prior, { role: 'user', content: text.slice(0, 2000) }]
    setRunning(true); setLive(''); ac.current = new AbortController()
    try {
      const full = await generate(msgs, setLive, ac.current.signal)
      if (full) update(s => ({ ...s, chats: s.chats.map(c => c.id === id ? { ...c, messages: [...c.messages, { role: 'assistant', content: full }] } : c) }))
    } catch (e: any) { setErr(e.message) }
    setRunning(false); setLive('')
  }
  const bubble = (mine: boolean) => ({ display: 'inline-block', maxWidth: '88%', textAlign: 'left' as const, whiteSpace: 'pre-wrap' as const, padding: '10px 14px', borderRadius: 14, background: mine ? 'rgba(118,85,183,.35)' : 'rgba(255,255,255,.05)', border: '1px solid var(--line)' })
  return (
    <div className="page"><h1>AI Astrologer</h1>
      <div className="notice">The model only <b>interprets</b> chart data calculated by ASTRA's ephemeris. It can still make mistakes; treat it as a reflective guide, not an authority.</div>
      <AIGate />
      <div className="panel"><h3>Your verified chart facts</h3><p className="muted" style={{ whiteSpace: 'pre-line' }}>{ctx.split('DETAILS:')[0].replace('KEY FACTS (copy these exactly):\n', '')}</p><small className="faint">Calculated by ASTRA. If the AI says something different, these are right.</small>
        <label style={{ display: 'flex', gap: 8 }}><input type="checkbox" style={{ width: 'auto' }} checked={share} onChange={e => setShare(e.target.checked)} />Let the assistant use my saved birth chart</label>
        <button className="btn ghost" onClick={() => setShowCtx(!showCtx)}>{showCtx ? 'Hide' : 'Show'} everything it receives</button>{showCtx && <pre>{ctx}</pre>}</div>
      <div className="grid chatgrid">
        <div className="panel"><button className="btn" style={{ width: '100%' }} onClick={() => { setCid(''); setLive('') }}>+ New conversation</button>
          {st.chats.map(c => <div key={c.id} style={{ marginTop: 8 }}><button className="btn ghost" style={{ width: '100%', textAlign: 'left', borderColor: c.id === cid ? 'var(--gold)' : undefined }} onClick={() => setCid(c.id)}>{c.title}</button>
            {c.id === cid && <small className="row"><a href="#/ai" onClick={e => { e.preventDefault(); const t = prompt('Conversation title', c.title); if (t?.trim()) update(s => ({ ...s, chats: s.chats.map(x => x.id === c.id ? { ...x, title: t.trim().slice(0, 60) } : x) })) }}>rename</a><a href="#/ai" onClick={e => { e.preventDefault(); update(s => ({ ...s, chats: s.chats.filter(x => x.id !== c.id) })); setCid('') }}>delete</a></small>}</div>)}</div>
        <div className="panel" style={{ minHeight: 360 }}>
          {!cur && !running && <><p className="muted">Ask anything about your chart. Try:</p><div className="row">{SUGGEST.map(s => <button key={s} className="btn ghost" onClick={() => send(s)}>{s}</button>)}</div></>}
          {cur?.messages.map((m, i) => <div key={i} style={{ margin: '12px 0', textAlign: m.role === 'user' ? 'right' : 'left' }}><div style={bubble(m.role === 'user')}>{m.content}</div></div>)}
          {running && <div style={{ margin: '12px 0' }}><div style={bubble(false)}>{live || '✦ Consulting your chart…'}</div></div>}
          {err && <div className="notice" role="alert" style={{ borderColor: '#d4768a' }}>{err}</div>}<div ref={end} />
          <form onSubmit={e => { e.preventDefault(); send(input) }} className="row" style={{ marginTop: 12 }}><input style={{ flex: 1 }} value={input} onChange={e => setInput(e.target.value)} placeholder="Ask about your chart…" />
            {running ? <button type="button" className="btn ghost" onClick={() => ac.current?.abort()}>Stop</button> : <button className="btn" disabled={!input.trim()}>Send</button>}</form></div></div>
      <p className="faint">Built with Llama.</p><Disclaimer /></div>
  )
}
