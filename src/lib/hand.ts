// Hand detection with Google's MediaPipe Hand Landmarker (free, Apache-2.0). Runs in the browser; the photo
// is never uploaded. It finds the hand and its joints. It does NOT detect palm lines.
import type { HandLandmarker, NormalizedLandmark } from '@mediapipe/tasks-vision'

const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm'
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'
let ready: Promise<HandLandmarker> | null = null
function load() {
  ready ??= (async () => {
    const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision')
    return HandLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(WASM), { baseOptions: { modelAssetPath: MODEL }, runningMode: 'IMAGE', numHands: 1 })
  })().catch(e => { ready = null; throw e })
  return ready
}
export interface HandInfo { points: NormalizedLandmark[]; shape: string; palmRatio: number; fingerRatio: number; indexToRing: number }
export async function detectHand(canvas: HTMLCanvasElement): Promise<HandInfo | null> {
  const r = (await load()).detect(canvas)
  const p = r.landmarks[0]
  if (!p) return null
  const d = (a: number, b: number) => Math.hypot((p[a].x - p[b].x) * canvas.width, (p[a].y - p[b].y) * canvas.height)
  const finger = (i: number) => d(i, i + 1) + d(i + 1, i + 2) + d(i + 2, i + 3)
  const palmLength = d(0, 9), palmRatio = d(5, 17) / palmLength, fingerRatio = finger(9) / palmLength
  const square = palmRatio >= 0.63, // index-to-little knuckle width against wrist-to-knuckle length
    longFingers = fingerRatio >= 0.82
  const shape = square ? (longFingers ? 'Air' : 'Earth') : (longFingers ? 'Water' : 'Fire')
  return { points: p, shape, palmRatio, fingerRatio, indexToRing: finger(5) / finger(13) }
}
/** Approximate mount positions from the joints, as fractions of the image. */
export function mountPositions(p: { x: number; y: number }[]) {
  const mix = (a: number, b: number, t: number) => ({ x: p[a].x + (p[b].x - p[a].x) * t, y: p[a].y + (p[b].y - p[a].y) * t })
  return { Jupiter: mix(5, 0, 0.14), Saturn: mix(9, 0, 0.14), Apollo: mix(13, 0, 0.14), Mercury: mix(17, 0, 0.14), Venus: mix(2, 9, 0.2), Luna: mix(0, 17, 0.3), Mars: mix(5, 0, 0.45) }
}
