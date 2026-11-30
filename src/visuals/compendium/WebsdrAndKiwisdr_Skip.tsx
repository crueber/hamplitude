import { useState } from 'react'
import { C, Choice, Controls, Diagram, Ln, Readout, Slider, T, fmt } from '../kit'

// Illustrative mirror, not live data. R = 6371 km, layer h = 300 km (about 186 miles).
// sin φ = R·cos e / (R+h). A ray returns only if f ≤ fc / cos φ (secant law).
// One-hop miles = 2R·(π/2 − e − φ) / 1.609344, at the highest returning elevation.
// If f ≤ fc every angle returns (no skip). If even e = 0 does not return, skywave is closed.
// Ground wave is a fixed illustrative 30 miles. Receivers are generic distances, not places.
const R = 6371, H = 300, MI = 1.609344, GW = 30
const X0 = 72, PX = 524, SPAN = 2500
const xAt = (mi: number) => X0 + (Math.max(0, Math.min(mi, SPAN)) / SPAN) * PX
const yG = (x: number) => 126 + 16 * ((x - 334) / 334) ** 2
const yI = (x: number) => yG(x) - 72
const sec = (e: number) => 1 / Math.cos(Math.asin((R * Math.cos(e)) / (R + H)))
const hopMi = (e: number) => (2 * R * (Math.PI / 2 - e - Math.asin((R * Math.cos(e)) / (R + H)))) / MI

type Sky = { kind: 'none' } | { kind: 'closed' } | { kind: 'skip'; mi: number }
function skyOf(f: number, fc: number): Sky {
  if (f <= fc) return { kind: 'none' }
  if (f > fc * sec(0)) return { kind: 'closed' }
  let lo = 0, hi = Math.PI / 2
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2
    if (fc * sec(mid) >= f) lo = mid
    else hi = mid
  }
  return { kind: 'skip', mi: hopMi(lo) }
}
function ribbon(top: (x: number) => number, bot: (x: number) => number, a = 20, b = 620) {
  const n = 28, p: string[] = []
  for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n; p.push(`${x.toFixed(1)},${top(x).toFixed(1)}`) }
  for (let i = n; i >= 0; i--) { const x = a + ((b - a) * i) / n; p.push(`${x.toFixed(1)},${bot(x).toFixed(1)}`) }
  return `M${p.join('L')}Z`
}
const CARDS = [{ id: 'A', mi: 100 }, { id: 'B', mi: 400 }, { id: 'C', mi: 1200 }, { id: 'D', mi: 2200 }]
// The site lets diagrams scroll sideways on phones; here the receiver status lives in HTML cards, so the drawing may shrink.
const fit = (el: SVGSVGElement | null) => { if (el) el.style.minWidth = '0' }
const WORDS = { gw: 'ground wave', skip: 'skip zone: silent', hear: 'hears you (skywave)', closed: 'passes through: band closed' } as const
type Hear = keyof typeof WORDS
const COL: Record<Hear, string> = { gw: C.ink, skip: C.bad, hear: C.good, closed: C.bad }

/** Frequency and layer strength move the skip zone, and which example receivers hear you. */
export function WebsdrAndKiwisdr_Skip() {
  const [f, setF] = useState(14)
  const [layer, setLayer] = useState<'weak' | 'strong'>('weak')
  const fc = layer === 'weak' ? 6 : 10
  const sky = skyOf(f, fc)
  const milesTxt = (sky.kind === 'skip' ? Math.round(sky.mi / 10) * 10 : 0).toLocaleString('en-US')
  const hear = (d: number): Hear => {
    if (d <= GW) return 'gw'
    if (sky.kind === 'closed') return 'closed'
    if (sky.kind === 'none') return 'hear'
    return d < sky.mi ? 'skip' : 'hear'
  }
  const title = sky.kind === 'closed'
    ? `At ${fmt(f, 3)} megahertz the layer does not return a skywave, so the band is closed.`
    : sky.kind === 'none'
      ? `At ${fmt(f, 3)} megahertz, at or below the ${fmt(fc, 1)} megahertz critical frequency, every angle returns and there is no skip zone.`
      : `At ${fmt(f, 3)} megahertz the skip zone ends about ${milesTxt} miles out. A nearer receiver hears no skywave.`
  const hop = (mi: number) => {
    const x1 = xAt(mi), xm = (X0 + x1) / 2
    return `${X0},${yG(X0).toFixed(1)} ${xm.toFixed(1)},${(yI(xm) + 10).toFixed(1)} ${x1.toFixed(1)},${yG(x1).toFixed(1)}`
  }
  // Below the critical frequency every angle returns, so a single landing would look like a skip edge.
  const fan = [280, 800, 1400, 2100]
  const wide = sky.kind === 'skip' && xAt(sky.mi) - xAt(GW) > 140
  const mid = sky.kind === 'skip' ? (xAt(GW) + xAt(sky.mi)) / 2 : 0
  return (
    <>
      <Diagram w={640} h={204} svgRef={fit} title={`${title} ${CARDS.map((c) => `Receiver ${c.id}, ${c.mi} miles: ${WORDS[hear(c.mi)]}.`).join(' ')}`} caption="Illustrative example, not live data. Ground wave about 30 miles.">
        <path d={ribbon((x) => yI(x) - 11, (x) => yI(x) + 11)} fill={C.power} fillOpacity={0.16} stroke={C.power} strokeDasharray="6 5" strokeWidth={2} />
        <T x={620} y={yI(600) - 24} anchor="end" size={16} bold color={C.power}>ionosphere</T>
        <path d={ribbon(yG, (x) => yG(x) + 26, 8, 632)} fill={C.fill} stroke={C.muted} strokeWidth={1.5} />
        {sky.kind === 'skip' && sky.mi > GW && <path d={ribbon((x) => yG(x) - 12, yG, xAt(GW), xAt(sky.mi))} fill={C.bad} fillOpacity={0.2} />}
        {sky.kind === 'none' && <path d={ribbon((x) => yG(x) - 10, yG, xAt(GW), xAt(SPAN))} fill={C.good} fillOpacity={0.16} />}
        {sky.kind === 'skip' && <polyline points={hop(sky.mi)} fill="none" stroke={C.signal} strokeWidth={3} strokeDasharray="2 7" strokeLinecap="round" strokeLinejoin="round" />}
        {sky.kind === 'none' && fan.map((mi) => {
          const x1 = xAt(mi)
          return <Ln key={mi} x1={X0} y1={yG(X0) - 14} x2={x1} y2={yI(x1) + 6} color={C.signal} width={2.5} dash="2 7" />
        })}
        {sky.kind === 'closed' && <Ln x1={X0} y1={yG(X0) - 16} x2={X0 + 30} y2={14} color={C.bad} width={3} dash="2 7" />}
        {wide && <T x={mid} y={yG(mid) - 30} anchor="middle" size={16} bold color={C.bad}>skip zone</T>}
        {sky.kind !== 'skip' && <T x={330} y={20} anchor="middle" size={16} bold color={sky.kind === 'closed' ? C.bad : C.good}>{sky.kind === 'closed' ? 'passes through: band closed' : 'no skip zone'}</T>}
        <Ln x1={X0} y1={yG(X0)} x2={X0} y2={yG(X0) - 18} color={C.ink} width={4} />
        <T x={X0 - 10} y={yG(X0) - 26} anchor="end" size={16} bold>You</T>
        {CARDS.map((c) => {
          const col = COL[hear(c.mi)], gx = xAt(c.mi)
          return (
            <g key={c.mi}>
              <circle cx={gx} cy={yG(gx) - 4} r={6.5} fill={col} stroke={C.bg} strokeWidth={2} />
              <T x={gx} y={yG(gx) + 44} anchor="middle" size={18} bold color={col}>{c.id}</T>
            </g>
          )
        })}
      </Diagram>
      <div aria-live="polite" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(132px, 1fr))', gap: 10, margin: '-6px 0 20px' }}>
        {CARDS.map((c) => {
          const col = COL[hear(c.mi)]
          return (
            <div key={c.mi} style={{ border: `2px solid ${col}`, borderRadius: 'var(--r-sm)', background: 'var(--surface-2)', padding: '8px 10px', textAlign: 'center', lineHeight: 1.35 }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--ink)' }}>{`${c.id} · ${c.mi.toLocaleString('en-US')} mi`}</div>
              <div style={{ fontWeight: 700, fontSize: 13, color: col }}>{WORDS[hear(c.mi)]}</div>
            </div>
          )
        })}
      </div>
      <Controls>
        <Slider label="Frequency" value={f} min={3} max={30} step={0.5} onChange={(v) => setF(Math.round(v * 2) / 2)} format={(v) => `${fmt(v, 3)} MHz`} color="var(--d-signal)" />
        <div>
          <span className="ctl-label" style={{ display: 'block', marginBottom: 6 }}>Layer strength</span>
          <Choice label="Layer strength" value={layer} onChange={setLayer} options={[{ value: 'weak', label: 'Weaker (6 MHz)' }, { value: 'strong', label: 'Stronger (10 MHz)' }]} />
        </div>
        <Readout label={sky.kind === 'skip' ? 'Skip zone, about' : 'Skip zone'} value={sky.kind === 'skip' ? `to ${milesTxt}` : sky.kind === 'none' ? 'none' : 'band closed'} unit={sky.kind === 'skip' ? ' miles' : undefined} color={sky.kind === 'closed' ? C.bad : sky.kind === 'none' ? C.good : C.signal} />
      </Controls>
    </>
  )
}
