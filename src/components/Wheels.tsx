import { GLYPH, SIGN_GLYPH, norm, BodyId, SIGNS, fmtDeg } from '../lib/astro/core'
import type { WesternChart, Aspect } from '../lib/astro/charts'

const GOLD = '#D9B66F', LAV = '#A995D5', DIM = '#737C94'
export const ASPECT_COLOR: Record<string, string> = { Conjunction: '#E8D39B', Opposition: '#d4768a', Trine: '#6fb7a0', Square: '#d4768a', Sextile: '#6f9fd8', Quincunx: '#A995D5' }

/** Western wheel: Ascendant on the left, zodiac running counter-clockwise. */
export function Wheel({ chart }: { chart: WesternChart }) {
  const S = 420, c = S / 2, rOut = 196, rSign = 168, rHouse = 150, rPl = 128, rIn = 96
  const asc = chart.asc ?? 0
  const pt = (lon: number, r: number) => { const a = ((180 + (lon - asc)) * Math.PI) / 180; return [c + r * Math.cos(a), c - r * Math.sin(a)] as const }
  // spread glyphs that sit too close
  const sorted = [...chart.planets].filter(p => p.id !== 'Rahu' && p.id !== 'SouthNode').sort((a, b) => a.lon - b.lon)
  const placed: { id: BodyId; lon: number; shown: number }[] = []
  for (const p of sorted) { let s = p.lon; const prev = placed[placed.length - 1]; if (prev && norm(s - prev.shown) < 7) s = prev.shown + 7; placed.push({ id: p.id, lon: p.lon, shown: s }) }
  const pos = (id: string) => { const p = chart.planets.find(x => x.id === id); return id === 'Asc' ? chart.asc : id === 'MC' ? chart.mc : p?.lon }
  return (
    <svg viewBox={`0 0 ${S} ${S}`} role="img" aria-label="Western natal chart wheel" style={{ width: '100%', maxWidth: 520 }}>
      <circle cx={c} cy={c} r={rOut} fill="rgba(16,23,43,.8)" stroke={GOLD} /><circle cx={c} cy={c} r={rSign} fill="none" stroke={GOLD} strokeOpacity=".5" />
      <circle cx={c} cy={c} r={rIn} fill="rgba(8,13,27,.6)" stroke={LAV} strokeOpacity=".3" />
      {SIGN_GLYPH.map((g, i) => { const [x, y] = pt(i * 30 + 15, (rOut + rSign) / 2); const [x1, y1] = pt(i * 30, rOut), [x2, y2] = pt(i * 30, rSign)
        return <g key={i}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke={GOLD} strokeOpacity=".5" /><text x={x} y={y} fill={GOLD} fontSize="15" textAnchor="middle" dominantBaseline="central"><title>{SIGNS[i]}</title>{g}</text></g> })}
      {chart.houses && chart.houses.cusps.map((cu, i) => { const [x1, y1] = pt(cu, rSign), [x2, y2] = pt(cu, rIn); const [tx, ty] = pt(cu + 4, rHouse)
        return <g key={i}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke={i % 3 === 0 ? GOLD : LAV} strokeOpacity={i % 3 === 0 ? 0.9 : 0.35} strokeWidth={i % 3 === 0 ? 1.4 : 1} /><text x={tx} y={ty} fill={DIM} fontSize="10" textAnchor="middle" dominantBaseline="central">{i + 1}</text></g> })}
      {chart.aspects.filter(a => a.name !== 'Quincunx').map((a: Aspect, i) => { const p1 = pos(a.a), p2 = pos(a.b); if (p1 === undefined || p2 === undefined) return null; const [x1, y1] = pt(p1, rIn), [x2, y2] = pt(p2, rIn)
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={ASPECT_COLOR[a.name]} strokeOpacity=".55"><title>{`${a.a} ${a.name} ${a.b} (orb ${a.orb}°)`}</title></line> })}
      {placed.map(p => { const [x, y] = pt(p.shown, rPl); const [tx, ty] = pt(p.lon, rSign - 2); const [ux, uy] = pt(p.lon, rSign - 8)
        const pl = chart.planets.find(q => q.id === p.id)!
        return <g key={p.id}><line x1={tx} y1={ty} x2={ux} y2={uy} stroke="#F4F1EA" /><text x={x} y={y} fill="#F4F1EA" fontSize="17" textAnchor="middle" dominantBaseline="central"><title>{`${p.id} ${fmtDeg(p.lon)} ${SIGNS[pl.sign]}${pl.retrograde ? ' ℞' : ''}`}</title>{GLYPH[p.id]}</text></g> })}
      {chart.asc !== undefined && <text x={c - rOut - 2} y={c - 8} fill={GOLD} fontSize="10" textAnchor="end">ASC</text>}
    </svg>
  )
}

export interface Placement { id: string; sign: number }
const SOUTH_POS: Record<number, [number, number]> = { 11: [0, 0], 0: [1, 0], 1: [2, 0], 2: [3, 0], 3: [3, 1], 4: [3, 2], 5: [3, 3], 6: [2, 3], 7: [1, 3], 8: [0, 3], 9: [0, 2], 10: [0, 1] }
const SHORT: Record<string, string> = { Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me', Jupiter: 'Ju', Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra', Ketu: 'Ke', Lagna: 'La' }
export function SouthIndian({ items, lagnaSign, title }: { items: Placement[]; lagnaSign?: number; title: string }) {
  const W = 360, cell = W / 4
  return (
    <svg viewBox={`0 0 ${W} ${W}`} role="img" aria-label={title} style={{ width: '100%', maxWidth: 420 }}>
      <rect x="1" y="1" width={W - 2} height={W - 2} fill="rgba(16,23,43,.8)" stroke={GOLD} />
      <rect x={cell} y={cell} width={cell * 2} height={cell * 2} fill="rgba(8,13,27,.7)" stroke={GOLD} strokeOpacity=".5" />
      <text x={W / 2} y={W / 2} fill={GOLD} textAnchor="middle" fontFamily="Cormorant Garamond,serif" fontSize="16">{title}</text>
      {Object.entries(SOUTH_POS).map(([s, [cx, cy]]) => { const sign = Number(s); const here = items.filter(i => i.sign === sign)
        return <g key={s}><rect x={cx * cell} y={cy * cell} width={cell} height={cell} fill="none" stroke={GOLD} strokeOpacity=".5" />
          {lagnaSign === sign && <line x1={cx * cell} y1={cy * cell} x2={cx * cell + 14} y2={cy * cell} stroke={GOLD} strokeWidth="3" />}
          <text x={cx * cell + 4} y={cy * cell + 12} fill={DIM} fontSize="9">{SIGNS[sign].slice(0, 3)}</text>
          {here.map((h, k) => <text key={h.id} x={cx * cell + 8 + (k % 2) * 40} y={cy * cell + 34 + Math.floor(k / 2) * 16} fill={h.id === 'Lagna' ? GOLD : '#F4F1EA'} fontSize="13">{SHORT[h.id] ?? h.id}</text>)}</g> })}
    </svg>
  )
}

const NORTH_POS: [number, number][] = [[150, 80], [75, 36], [34, 75], [75, 150], [34, 225], [75, 264], [150, 220], [225, 264], [266, 225], [225, 150], [266, 75], [225, 36]]
export function NorthIndian({ items, lagnaSign, title }: { items: Placement[]; lagnaSign: number; title: string }) {
  return (
    <svg viewBox="0 0 300 300" role="img" aria-label={title} style={{ width: '100%', maxWidth: 420 }}>
      <rect x="1" y="1" width="298" height="298" fill="rgba(16,23,43,.8)" stroke={GOLD} />
      <path d="M1 1L299 299M299 1L1 299M150 1L299 150L150 299L1 150Z" fill="none" stroke={GOLD} strokeOpacity=".6" />
      {NORTH_POS.map(([x, y], h) => { const sign = (lagnaSign + h) % 12; const here = items.filter(i => i.sign === sign)
        return <g key={h}><text x={x} y={y - 12} fill={DIM} fontSize="10" textAnchor="middle">{sign + 1}</text>
          {here.map((p, k) => <text key={p.id} x={x + (k % 2 ? 14 : -14) * (here.length > 1 ? 1 : 0)} y={y + 4 + Math.floor(k / 2) * 14} fill={p.id === 'Lagna' ? GOLD : '#F4F1EA'} fontSize="12" textAnchor="middle">{SHORT[p.id] ?? p.id}</text>)}</g> })}
    </svg>
  )
}
