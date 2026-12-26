import { useState } from 'react'
import { HashRouter, Routes, Route, NavLink, Navigate, useNavigate } from 'react-router-dom'
import { useStore } from './lib/store'
import { LIBRARY } from './lib/library'
import Home from './pages/Home'; import Onboarding from './pages/Onboarding'; import Chart from './pages/Chart'; import Horoscope from './pages/Horoscope'
import Tarot from './pages/Tarot'; import Numerology from './pages/Numerology'; import Calendar from './pages/Calendar'; import Journal from './pages/Journal'
import Library from './pages/Library'; import Settings from './pages/Settings'; import Palm from './pages/Palm'; import Compat from './pages/Compat'; import About from './pages/About'; import AI from './pages/AI'; import Bell from './components/Bell'

const NAV: [string, string, string][] = [['/', '⌂', 'Home'], ['/chart', '☉', 'My Birth Chart'], ['/palm', '✋', 'Palm Reading'], ['/horoscope', '✦', 'Daily Horoscope'], ['/tarot', '🂠', 'Tarot'], ['/numerology', '∞', 'Numerology'], ['/compatibility', '♡', 'Compatibility'], ['/ai', '✧', 'AI Astrologer'], ['/calendar', '☾', 'Cosmic Calendar'], ['/library', '❖', 'Astrology Library'], ['/journal', '✎', 'My Journal'], ['/settings', '⚙', 'Profile & Settings'], ['/about', 'ⓘ', 'About & Privacy']]
const BOTTOM = ['/', '/chart', '/horoscope', '/ai']

function Search() {
  const [q, setQ] = useState(''); const nav = useNavigate()
  const hits = q.length < 2 ? [] : [...NAV.filter(n => n[2].toLowerCase().includes(q.toLowerCase())).map(n => ({ t: n[2], to: n[0] })), ...LIBRARY.filter(a => (a.title + a.body).toLowerCase().includes(q.toLowerCase())).slice(0, 5).map(a => ({ t: 'Library: ' + a.title, to: '/library?a=' + a.id }))]
  return <div className="search"><input aria-label="Search" placeholder="Search ASTRA…" value={q} onChange={e => setQ(e.target.value)} />{hits.length > 0 && <div className="results">{hits.map((h, i) => <a key={i} href={'#' + h.to} onClick={e => { e.preventDefault(); nav(h.to); setQ('') }}>{h.t}</a>)}</div>}</div>
}
function Shell() {
  const [col, setCol] = useState(false); const [more, setMore] = useState(false); const st = useStore()
  return <div className={'shell' + (col ? ' collapsed' : '')}><div className="stars" aria-hidden />
    <aside className="side"><div className="brand">ASTRA</div><div className="tag">YOUR PERSONAL COSMIC GUIDE</div>
      <nav className="nav">{NAV.map(([to, ic, l]) => <NavLink key={to} to={to} end={to === '/'} title={l}><span className="ic">{ic}</span><span className="lbl">{l}</span></NavLink>)}</nav>
      <button className="btn ghost" style={{ marginTop: 'auto' }} onClick={() => setCol(!col)} aria-label="Collapse sidebar">{col ? '»' : '« Collapse'}</button></aside>
    <div className="main"><div className="top"><Search /><span className="faint">{st.profiles.length ? '' : 'No profile yet'}</span><Bell /></div>
      <Routes><Route path="/" element={<Home />} /><Route path="/onboarding" element={<Onboarding />} /><Route path="/chart" element={<Chart />} /><Route path="/horoscope" element={<Horoscope />} /><Route path="/tarot" element={<Tarot />} />
        <Route path="/numerology" element={<Numerology />} /><Route path="/calendar" element={<Calendar />} /><Route path="/journal" element={<Journal />} /><Route path="/library" element={<Library />} /><Route path="/settings" element={<Settings />} />
        <Route path="/palm" element={<Palm />} /><Route path="/compatibility" element={<Compat />} /><Route path="/ai" element={<AI />} /><Route path="/about" element={<About />} /><Route path="*" element={<Navigate to="/" />} /></Routes></div>
    {more && <div className="sheet" onClick={() => setMore(false)}>{NAV.filter(n => !BOTTOM.includes(n[0])).map(([to, ic, l]) => <NavLink key={to} to={to}>{ic} {l}</NavLink>)}</div>}
    <nav className="bottom">{NAV.filter(n => BOTTOM.includes(n[0])).map(([to, ic, l]) => <NavLink key={to} to={to} end={to === '/'}><span className="ic">{ic}</span>{l.replace('My ', '').replace('Daily ', '')}</NavLink>)}<button onClick={() => setMore(!more)}><span className="ic">☰</span>More</button></nav></div>
}
export default function App() { return <HashRouter><Shell /></HashRouter> }
