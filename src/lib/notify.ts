// In-app notifications, computed on the device from the opted-in categories. There is no push server,
// so nothing can be delivered while ASTRA is closed (use the calendar .ics reminders for that).
import { State, activeProfile, NotifyKey } from './store'
import { moonPhaseName } from './events'
import { westernChart, transitAspects } from './astro/charts'
import { LIBRARY } from './library'

export const NOTIFY_LABEL: Record<NotifyKey, string> = { daily: 'Daily horoscope', weekly: 'Weekly horoscope', transits: 'Important planetary transits', moon: 'New and full moon', events: 'Saved event reminders', journal: 'Journal reminder', library: 'Something new to learn' }
export interface Note { id: string; text: string; to: string }
export function notifications(s: State, now = new Date()): Note[] {
  const out: Note[] = []; const today = now.toLocaleDateString('en-CA'); const week = Math.floor((now.getTime() / 86400000 + 3) / 7); const on = s.notify
  if (on.daily) out.push({ id: `daily-${today}`, text: 'Your daily reading is ready.', to: '/horoscope' })
  if (on.weekly) out.push({ id: `weekly-${week}`, text: 'A new week: see your weekly reading.', to: '/horoscope' })
  const p = activeProfile(s)
  if (on.transits && p) for (const t of transitAspects(westernChart(p), now)) if (['Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'].includes(t.transit) && t.orb <= 0.5) out.push({ id: `tr-${t.transit}-${t.name}-${t.natal}-${week}`, text: `${t.transit} ${t.name.toLowerCase()} your natal ${t.natal} is close to exact.`, to: '/chart' })
  if (on.moon) { const m = moonPhaseName(now); if (m.name === 'New Moon' || m.name === 'Full Moon') out.push({ id: `moon-${m.name}-${week}`, text: `It is around the ${m.name}.`, to: '/calendar' }) }
  if (on.events) for (const e of s.events) { const d = (new Date(e.date).getTime() - now.getTime()) / 86400000; if (d > -0.5 && d <= 3) out.push({ id: `ev-${e.id}`, text: `${e.title} — ${new Date(e.date).toLocaleString()}`, to: '/calendar' }) }
  if (on.journal && !s.journal.some(j => new Date(j.date).toLocaleDateString('en-CA') === today)) out.push({ id: `jr-${today}`, text: 'Take a minute to write today\'s reflection.', to: '/journal' })
  if (on.library) { const a = LIBRARY.filter(a => !s.learned.includes(a.id))[Math.floor(now.getTime() / 86400000) % Math.max(1, LIBRARY.length - s.learned.length)]; if (a) out.push({ id: `lib-${today}`, text: `Learn something: ${a.title}`, to: `/library?a=${a.id}` }) }
  return out.filter(n => !s.dismissed.includes(n.id))
}
/** Mirrors new notes to the system notification tray while the app is open, if the user allowed it. */
export function announce(notes: Note[]) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
  const seen: string[] = JSON.parse(localStorage.getItem('astra.notified') ?? '[]')
  for (const n of notes) if (!seen.includes(n.id)) { try { new Notification('ASTRA', { body: n.text, tag: n.id }) } catch { return } seen.push(n.id) }
  localStorage.setItem('astra.notified', JSON.stringify(seen.slice(-100)))
}
