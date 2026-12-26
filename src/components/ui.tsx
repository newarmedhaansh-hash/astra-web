import { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { DISCLAIMER } from '../lib/interp'

export const Disclaimer = () => <p className="faint" style={{ fontSize: '.78rem' }}>{DISCLAIMER}</p>
export function Setup({ title, children, env }: { title: string; children: ReactNode; env?: string[] }) {
  return <div className="setup"><span className="pill warn">Setup required</span><h3 style={{ marginTop: 8 }}>{title}</h3>{children}
    {env && <><p className="muted">Environment variables (set in <code>.env.local</code>, never in frontend source):</p><pre>{env.join('\n')}</pre></>}</div>
}
export function NeedProfile() {
  return <div className="panel"><h2>Add your birth details first</h2><p className="muted">ASTRA calculates everything from your birth date, time and place.</p><Link className="btn" to="/onboarding">Start onboarding</Link></div>
}
export const Warnings = ({ list }: { list: string[] }) => <>{list.map((w, i) => <div key={i} className="notice">{w}</div>)}</>
export const fmtDate = (d: Date, zone?: string) => d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone: zone })
export const fmtDay = (d: Date) => d.toLocaleDateString(undefined, { dateStyle: 'medium' })
