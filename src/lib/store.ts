// Storage abstraction. Today: browser localStorage (private to this device, nothing is sent anywhere).
// Replace this module with a Supabase-backed implementation (see README) without touching the UI.
import { useSyncExternalStore } from 'react'
import type { BirthInput } from './astro/charts'
import type { HouseSystem, Ayanamsa } from './astro/core'

export interface SavedProfile extends BirthInput { id: string; label: string; own: boolean; consent: boolean }
export interface Prefs { tradition: 'vedic' | 'western' | 'both'; style: 'detailed' | 'balanced' | 'simple'; focus: string; houseSystem: HouseSystem; ayanamsa: Ayanamsa; language: string }
export interface JournalEntry { id: string; date: string; mood: string; text: string; tag: string; attach?: string }
export interface SavedReading { id: string; date: string; kind: string; title: string; text: string }
export interface SavedEvent { id: string; title: string; date: string; detail: string }
export interface Pt { x: number; y: number } // fractions of image width / height
export interface PalmReading { id: string; date: string; hand: 'left' | 'right'; shape: string; lines: Record<string, { points: Pt[]; length: string; curve: string; depth: string }>; mounts: Record<string, string>; hasPhoto: boolean; note: string }
export type NotifyKey = 'daily' | 'weekly' | 'transits' | 'moon' | 'events' | 'journal' | 'library'
export interface SavedTarot { id: string; date: string; spread: string; question: string; cards: { name: string; reversed: boolean; position: string }[] }
export interface Chat { id: string; title: string; messages: { role: 'user' | 'assistant'; content: string }[] }
export interface State { chats: Chat[]; palms: PalmReading[]; saved: SavedReading[]; events: SavedEvent[]; notify: Partial<Record<NotifyKey, boolean>>; dismissed: string[]; learned: string[]; profiles: SavedProfile[]; activeId?: string; prefs: Prefs; journal: JournalEntry[]; tarot: SavedTarot[]; bookmarks: string[] }

const KEY = 'astra.v1'
const DEFAULT: State = { chats: [], palms: [], saved: [], events: [], notify: {}, dismissed: [], learned: [], profiles: [], prefs: { tradition: 'both', style: 'balanced', focus: 'general', houseSystem: 'placidus', ayanamsa: 'lahiri', language: 'en' }, journal: [], tarot: [], bookmarks: [] }
let state: State = load()
const listeners = new Set<() => void>()
function load(): State { try { const raw = localStorage.getItem(KEY); if (!raw) return DEFAULT; const j = JSON.parse(raw); return { ...DEFAULT, ...j, prefs: { ...DEFAULT.prefs, ...j.prefs } } } catch { return DEFAULT } }
export function update(fn: (s: State) => State) { state = fn(state); localStorage.setItem(KEY, JSON.stringify(state)); listeners.forEach(l => l()) }
export function useStore(): State { return useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb) }, () => state) }
export const uid = () => crypto.randomUUID()
export function activeProfile(s: State) { return s.profiles.find(p => p.id === s.activeId) ?? s.profiles[0] }
export function exportData() { return JSON.stringify(state, null, 2) }
export function deleteAllData() { localStorage.removeItem(KEY); state = DEFAULT; listeners.forEach(l => l()) }

export function saveReading(kind: string, title: string, text: string) { update(s => ({ ...s, saved: [{ id: uid(), date: new Date().toISOString(), kind, title, text }, ...s.saved] })) }
/** Restore a backup made with "Export my data". Throws if the file is not an ASTRA backup. */
export function importData(raw: string) {
  const j = JSON.parse(raw)
  if (!j || !Array.isArray(j.profiles) || !Array.isArray(j.journal)) throw new Error('This is not an ASTRA backup file.')
  const ok = j.profiles.every((p: any) => typeof p.id === 'string' && typeof p.zone === 'string' && [p.year, p.month, p.day, p.lat, p.lon].every(Number.isFinite))
  if (!ok) throw new Error('A birth profile in this file is incomplete.')
  update(() => ({ ...DEFAULT, ...j, prefs: { ...DEFAULT.prefs, ...j.prefs } }))
}
