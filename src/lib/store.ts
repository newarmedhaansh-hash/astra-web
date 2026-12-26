// Storage abstraction. Today: browser localStorage (private to this device, nothing is sent anywhere).
// Replace this module with a Supabase-backed implementation (see README) without touching the UI.
import { useSyncExternalStore } from 'react'
import type { BirthInput } from './astro/charts'
import type { HouseSystem } from './astro/core'

export interface SavedProfile extends BirthInput { id: string; label: string; own: boolean; consent: boolean }
export interface Prefs { tradition: 'vedic' | 'western' | 'both'; style: 'detailed' | 'balanced' | 'simple'; focus: string; houseSystem: HouseSystem; language: string }
export interface JournalEntry { id: string; date: string; mood: string; text: string; tag: string }
export interface SavedTarot { id: string; date: string; spread: string; question: string; cards: { name: string; reversed: boolean; position: string }[] }
export interface Chat { id: string; title: string; messages: { role: 'user' | 'assistant'; content: string }[] }
export interface State { chats: Chat[]; profiles: SavedProfile[]; activeId?: string; prefs: Prefs; journal: JournalEntry[]; tarot: SavedTarot[]; bookmarks: string[] }

const KEY = 'astra.v1'
const DEFAULT: State = { chats: [], profiles: [], prefs: { tradition: 'both', style: 'balanced', focus: 'general', houseSystem: 'placidus', language: 'en' }, journal: [], tarot: [], bookmarks: [] }
let state: State = load()
const listeners = new Set<() => void>()
function load(): State { try { const raw = localStorage.getItem(KEY); return raw ? { ...DEFAULT, ...JSON.parse(raw) } : DEFAULT } catch { return DEFAULT } }
export function update(fn: (s: State) => State) { state = fn(state); localStorage.setItem(KEY, JSON.stringify(state)); listeners.forEach(l => l()) }
export function useStore(): State { return useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb) }, () => state) }
export const uid = () => crypto.randomUUID()
export function activeProfile(s: State) { return s.profiles.find(p => p.id === s.activeId) ?? s.profiles[0] }
export function exportData() { return JSON.stringify(state, null, 2) }
export function deleteAllData() { localStorage.removeItem(KEY); state = DEFAULT; listeners.forEach(l => l()) }
