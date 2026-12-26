// The one AI model, run inside the visitor's own browser (WebGPU) with WebLLM. Weights download once over
// their connection and are cached; inference happens on their device. No server, no key, no cost.
import { useSyncExternalStore } from 'react'
import type { MLCEngineInterface } from '@mlc-ai/web-llm'

export const MODEL = 'Llama-3.2-3B-Instruct-q4f16_1-MLC'
export const MODEL_SIZE = 'about 1.8 GB'
export interface Msg { role: 'system' | 'user' | 'assistant'; content: string }
export interface AIState { status: 'checking' | 'unsupported' | 'idle' | 'loading' | 'ready'; busy: boolean; progress: number; note: string; error: string }

let state: AIState = { status: 'checking', busy: false, progress: 0, note: '', error: '' }
const listeners = new Set<() => void>()
const set = (p: Partial<AIState>) => { state = { ...state, ...p }; listeners.forEach(l => l()) }
let checked = false
async function check() {
  if (checked) return
  checked = true
  let ok = false
  try { ok = !!(await (navigator as any).gpu?.requestAdapter()) } catch { ok = false }
  set({ status: ok ? 'idle' : 'unsupported' })
}
export function useAI() {
  return useSyncExternalStore(cb => { listeners.add(cb); void check(); return () => listeners.delete(cb) }, () => state)
}

let engine: MLCEngineInterface | null = null
export async function loadModel() {
  if (state.status !== 'idle') return
  set({ status: 'loading', error: '', progress: 0, note: 'Starting…' })
  try {
    const { CreateMLCEngine } = await import('@mlc-ai/web-llm') // lazy: keeps the main app small
    engine = await CreateMLCEngine(MODEL, { initProgressCallback: p => set({ note: p.text, progress: p.progress }) }, { context_window_size: 8192 })
    set({ status: 'ready', note: '' })
  } catch (e: any) { set({ status: 'idle', note: '', error: 'Could not load the model: ' + (e?.message ?? e) }) }
}

/** Streams a reply. onText receives the full text so far. */
export async function generate(messages: Msg[], onText: (t: string) => void, signal: AbortSignal): Promise<string> {
  if (!engine) throw new Error('Load the AI model first.')
  if (state.busy) throw new Error('The AI is still answering another request.')
  set({ busy: true })
  const stop = () => engine?.interruptGenerate()
  signal.addEventListener('abort', stop)
  try {
    let full = ''
    const stream = await engine.chat.completions.create({ messages, stream: true, temperature: 0.2, max_tokens: 700 })
    for await (const chunk of stream) { const t = chunk.choices[0]?.delta?.content ?? ''; if (t) { full += t; onText(full) } }
    return full
  } finally { signal.removeEventListener('abort', stop); set({ busy: false }) }
}
