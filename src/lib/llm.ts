// Provider-agnostic chat client. Default: local Ollama (free, private, no key) via the dev proxy /ollama.
// Optional: any OpenAI-compatible endpoint (many have free tiers). Settings live only in this browser.
import { BROWSER_MODELS, browserChat } from './webllm'
export interface Msg { role: 'system' | 'user' | 'assistant'; content: string }
export interface LLMConfig { provider: 'browser' | 'ollama' | 'openai'; model: string; baseUrl: string; apiKey: string }
const KEY = 'astra.llm.v2'
export const defaultConfig: LLMConfig = { provider: 'browser', model: BROWSER_MODELS[/Mobi|Android|iPhone|iPad/.test(navigator.userAgent) ? 0 : 1].id, baseUrl: '', apiKey: '' }
export const loadConfig = (): LLMConfig => { try { return { ...defaultConfig, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return defaultConfig } }
export const saveConfig = (c: LLMConfig) => localStorage.setItem(KEY, JSON.stringify(c))

export async function ollamaModels(): Promise<string[] | null> {
  try { const r = await fetch('/ollama/api/tags', { signal: AbortSignal.timeout(2500) }); if (!r.ok) return null; const j = await r.json(); return (j.models ?? []).map((m: any) => m.name) } catch { return null }
}

/** Streams assistant text. Calls onToken per chunk; resolves with the full reply. */
export async function chat(cfg: LLMConfig, messages: Msg[], onToken: (t: string) => void, signal: AbortSignal): Promise<string> {
  if (cfg.provider === 'browser') return browserChat(messages, onToken, signal)
  let full = ''
  if (cfg.provider === 'ollama') {
    const r = await fetch('/ollama/api/chat', { method: 'POST', signal, body: JSON.stringify({ model: cfg.model, messages, stream: true, options: { temperature: 0.6 } }) })
    if (!r.ok) throw new Error(r.status === 404 ? `Model "${cfg.model}" is not installed. Run: ollama pull ${cfg.model}` : `Ollama error ${r.status}`)
    await readLines(r, line => { const j = JSON.parse(line); const t = j.message?.content ?? ''; if (t) { full += t; onToken(t) } })
  } else {
    if (!cfg.baseUrl) throw new Error('Enter the endpoint base URL in AI settings.')
    const r = await fetch(cfg.baseUrl.replace(/\/$/, '') + '/chat/completions', { method: 'POST', signal, headers: { 'Content-Type': 'application/json', ...(cfg.apiKey ? { Authorization: 'Bearer ' + cfg.apiKey } : {}) }, body: JSON.stringify({ model: cfg.model, messages, stream: true, temperature: 0.6 }) })
    if (!r.ok) throw new Error(`Provider error ${r.status}: ${(await r.text()).slice(0, 200)}`)
    await readLines(r, line => { if (!line.startsWith('data:')) return; const d = line.slice(5).trim(); if (d === '[DONE]') return; const t = JSON.parse(d).choices?.[0]?.delta?.content ?? ''; if (t) { full += t; onToken(t) } })
  }
  return full
}
async function readLines(r: Response, fn: (l: string) => void) {
  const rd = r.body!.getReader(); const dec = new TextDecoder(); let buf = ''
  for (;;) { const { done, value } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true }); const parts = buf.split('\n'); buf = parts.pop()!; for (const p of parts) if (p.trim()) fn(p.trim()) }
  if (buf.trim()) fn(buf.trim())
}
