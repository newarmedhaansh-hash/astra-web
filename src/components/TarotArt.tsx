// Original, generated line-art for all 78 cards.
import type { Card } from '../lib/tarot'
const MAJOR = ['⟡', '∞', '☾', '♁', '♜', '⚚', '♡', '➶', '♌', '✶', '☸', '⚖', '⟂', '☽', '≋', '⛓', '↯', '★', '☾', '☀', '♪', '◎']
const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI']
const PIPS: Record<number, [number, number][]> = { 1: [[50, 75]], 2: [[50, 50], [50, 100]], 3: [[50, 45], [32, 95], [68, 95]], 4: [[30, 50], [70, 50], [30, 100], [70, 100]], 5: [[30, 45], [70, 45], [50, 75], [30, 105], [70, 105]], 6: [[30, 45], [70, 45], [30, 75], [70, 75], [30, 105], [70, 105]], 7: [[30, 42], [70, 42], [50, 60], [30, 78], [70, 78], [30, 110], [70, 110]], 8: [[30, 40], [70, 40], [30, 64], [70, 64], [30, 88], [70, 88], [30, 112], [70, 112]], 9: [[25, 45], [50, 45], [75, 45], [25, 75], [50, 75], [75, 75], [25, 105], [50, 105], [75, 105]], 10: [[30, 36], [70, 36], [30, 57], [70, 57], [30, 78], [70, 78], [30, 99], [70, 99], [30, 120], [70, 120]] }
function Pip({ suit, x, y, s = 1 }: { suit: string; x: number; y: number; s?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke="#E8D39B" strokeWidth="1.6">
    {suit === 'Wands' ? <><path d="M0 10V-10" /><path d="M0 -4l5 -4M0 2l-5 -4" /></> : suit === 'Cups' ? <><path d="M-8 -8h16c0 8-3 11-8 11s-8-3-8-11z" /><path d="M0 3v6M-5 9h10" /></> : suit === 'Swords' ? <><path d="M0 -11V7M-5 3h10M0 7v4" /></> : <><circle r="9" /><path d="M0 -6l3.5 10.5-9-6.5h11l-9 6.5z" /></>}
  </g>
}
export function TarotArt({ card }: { card: Card }) {
  const court = card.suit !== 'Major' && card.num > 10
  return <svg viewBox="0 0 100 150" width="100%" height="100%" role="img" aria-label={card.name}>
    <rect x="4" y="4" width="92" height="142" rx="8" fill="none" stroke="#D9B66F" strokeOpacity=".5" />
    {card.suit === 'Major' ? <><circle cx="50" cy="68" r="30" fill="none" stroke="#A995D5" /><circle cx="50" cy="68" r="38" fill="none" stroke="#D9B66F" strokeDasharray="2 6" /><text x="50" y="70" fontSize="34" textAnchor="middle" dominantBaseline="central" fill="#E8D39B">{MAJOR[card.num]}</text><text x="50" y="20" fontSize="10" textAnchor="middle" fill="#D9B66F">{ROMAN[card.num]}</text></>
      : court ? <><path d="M30 48l8 10 12-18 12 18 8-10-4 24H34z" fill="none" stroke="#D9B66F" strokeWidth="1.6" /><Pip suit={card.suit} x={50} y={96} s={1.8} /><text x="50" y="22" fontSize="9" textAnchor="middle" fill="#D9B66F">{card.name.split(' ')[0]}</text></>
      : PIPS[card.num].map(([x, y], i) => <Pip key={i} suit={card.suit} x={x} y={y} s={card.num === 1 ? 2.6 : 0.95} />)}
  </svg>
}
