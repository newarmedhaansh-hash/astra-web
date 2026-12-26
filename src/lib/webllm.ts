// Runs the model inside the visitor's own browser (WebGPU). Weights download once over their connection,
// are cached by the browser, and inference happens on their device. No server, no key, no cost.
import type { MLCEngineInterface } from '@mlc-ai/web-llm'
import type { Msg } from './llm'

export const BROWSER_MODELS = [
  { id: 'Llama-3.2-1B-Instruct-q4f16_1-MLC', label: 'Small — about 0.7 GB download (phones, older laptops)' },
  { id: 'Llama-3.2-3B-Instruct-q4f16_1-MLC', label: 'Better answers — about 1.8 GB download (recent computers)' },
]
export const hasWebGPU = async () => { try { return !!(await (navigator as any).gpu?.requestAdapter()) } catch { return false } }

let engine: MLCEngineInterface | null = null
let loaded = ''
export const isLoaded = (model: string) => loaded === model

export async function loadModel(model: string, onProgress: (text: string, fraction: number) => void) {
  if (loaded === model) return
  const { CreateMLCEngine } = await import('@mlc-ai/web-llm') // lazy: keeps the main app small
  await engine?.unload(); engine = null; loaded = ''
  engine = await CreateMLCEngine(model, { initProgressCallback: p => onProgress(p.text, p.progress) })
  loaded = model
}

export async function browserChat(messages: Msg[], onToken: (t: string) => void, signal: AbortSignal) {
  if (!engine) throw new Error('Download the model first.')
  const stop = () => engine?.interruptGenerate()
  signal.addEventListener('abort', stop)
  try {
    let full = ''
    const stream = await engine.chat.completions.create({ messages, stream: true, temperature: 0.2, max_tokens: 600 })
    for await (const chunk of stream) { const t = chunk.choices[0]?.delta?.content ?? ''; if (t) { full += t; onToken(t) } }
    return full
  } finally { signal.removeEventListener('abort', stop) }
}
