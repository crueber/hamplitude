import { useState } from 'react'
import { C, Choice, Diagram, Ln, T } from '../kit'

type Kind = 'afternoon' | 'evening'
// Typical windows and frequencies from Australian Bureau of Meteorology Space Weather Services and K9LA; geometry is schematic.
const KINDS: Record<Kind, { title: string; when: string; rows: [string, string][]; verdict: string }> = {
  afternoon: {
    title: 'Afternoon TEP', when: 'late afternoon to early evening',
    rows: [['Frequency', '10 m and 6 m, up to about 60 MHz'], ['Signal', 'strong, moderate multipath'], ['Modes', 'SSB voice works']],
    verdict: 'Afternoon TEP: crest to crest across the equator, no ground bounce between',
  },
  evening: {
    title: 'Evening TEP', when: 'about 1900 to 2300 local time',
    rows: [['Frequency', '144 MHz (2 m), rarely 432 MHz'], ['Signal', 'rapid flutter, deep fading'], ['Modes', 'CW and narrow modes']],
    verdict: 'Evening TEP: higher frequencies, but rapid flutter favors CW',
  },
}
const CX = 320, R = 1100, YTOP = 186
const surf = (x: number) => YTOP + R - Math.sqrt(R * R - (x - CX) ** 2)
const EARTH = Array.from({ length: 65 }, (_, i) => `${i ? 'L' : 'M'}${i * 10},${surf(i * 10).toFixed(1)}`).join('')
const BUBBLES: [number, number, number, number, number][] = [[296, 121, 6, 15, -8], [320, 119, 6, 16, 0], [344, 121, 6, 15, 8]]
const nX = 84, sX = 556, nC = 232, sC = 408, cY = 142

/** Side view of a transequatorial path from one equatorial ionization anomaly crest to the other, with an Afternoon / Evening toggle. */
export function TransequatorialPropagation_Path() {
  const [kind, setKind] = useState<Kind>('afternoon')
  const k = KINDS[kind], eve = kind === 'evening'
  const q = (x: number, y: number, cx: number, cy: number, ex: number, ey: number, t: number) => [2 * (1 - t) * t * cx + t * t * ex + (1 - t) ** 2 * x, 2 * (1 - t) * t * cy + t * t * ey + (1 - t) ** 2 * y]
  const [ax, ay] = q(nC, cY, nC - 20, cY + 10, nX, surf(nX) - 14, 0.5)
  const [bx, by] = q(sC, cY, sC + 20, cY + 10, sX, surf(sX) - 14, 0.55)
  const ang = (Math.atan2(by - (cY + 10), bx - (sC + 20)) * 180) / Math.PI
  const path = `M${nX},${(surf(nX) - 14).toFixed(1)} Q${nC - 20},${cY + 10} ${nC},${cY} L${sC},${cY} Q${sC + 20},${cY + 10} ${sX},${(surf(sX) - 14).toFixed(1)}`
  return (
    <>
      <Diagram w={640} h={336}
        title={`${k.title}, side view across the geomagnetic equator: a signal leaves one station, meets the ionization crest about 15 degrees magnetic latitude to one side, crosses to the crest on the other side without touching the ground, and comes down at the station opposite. ${k.when}: ${k.rows.map(([a, b]) => `${a.toLowerCase()}, ${b}`).join('; ')}. Illustrative diagram, not a forecast.`}
        caption="Illustrative diagram, not a forecast; crest positions and heights are schematic and not to scale.">
        <path d={`${EARTH} L640,336 L0,336 Z`} fill={C.fill2} />
        <path d={EARTH} fill="none" stroke={C.muted} strokeWidth={2} />
        <T x={20} y={20} size={14} bold color={C.ink}>{k.title}</T>
        <T x={20} y={40} size={12.5} color={C.muted}>{k.when}</T>
        <rect x={312} y={8} width={312} height={78} rx={10} fill={C.fill} stroke={C.muted} strokeWidth={1.5} />
        {k.rows.map(([a, b], i) => (
          <g key={a}>
            <T x={342} y={24 + i * 23} size={12.5} bold color={C.muted}>{a}</T>
            <T x={410} y={24 + i * 23} size={12.5}>{b}</T>
          </g>
        ))}
        {[nC, sC].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy={cY} rx={42} ry={18} fill={C.power} fillOpacity={0.25} stroke={C.power} strokeWidth={2} strokeDasharray="5 4" />
            <Ln x1={x} y1={cY + 20} x2={x} y2={surf(x) - 2} color={C.muted} width={1.5} dash="3 4" />
            <T x={x} y={218} anchor="middle" size={12} color={C.muted}>about 15°</T>
            <T x={x} y={238} anchor="middle" size={12} color={C.muted}>mag. latitude</T>
          </g>
        ))}
        <T x={nC} y={108} anchor="middle" size={12.5} bold color={C.power}>ionization crest</T>
        <T x={sC} y={108} anchor="middle" size={12.5} bold color={C.power}>ionization crest</T>
        <Ln x1={CX} y1={122} x2={CX} y2={surf(CX) + 4} color={C.muted} width={1.5} dash="6 5" />
        <T x={CX} y={218} anchor="middle" size={12} color={C.muted}>magnetic</T>
        <T x={CX} y={238} anchor="middle" size={12} color={C.muted}>equator</T>
        {eve && BUBBLES.map(([x, y, rx, ry, rot]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={C.resist} fillOpacity={0.18} stroke={C.resist} strokeWidth={1.5} transform={`rotate(${rot} ${x} ${y})`} />)}
        {eve && <T x={CX} y={91} anchor="middle" size={12} color={C.resist}>spread-F bubbles</T>}
        <path d={path} fill="none" stroke={C.signal} strokeWidth={3} />
        <polygon points={`${ax + 9},${ay} ${ax - 6},${ay - 6} ${ax - 6},${ay + 6}`} fill={C.signal} />
        <polygon points="9,0 -6,-6 -6,6" fill={C.signal} transform={`translate(${bx} ${by}) rotate(${ang})`} />
        {[[nX, 'Station N'], [sX, 'Station S']].map(([x, l]) => (
          <g key={l}>
            <Ln x1={x as number} y1={surf(x as number)} x2={x as number} y2={surf(x as number) - 16} color={C.ink} width={3} />
            <circle cx={x as number} cy={surf(x as number) - 18} r={4} fill={C.ink} />
            <T x={(x as number) + ((x as number) < CX ? -8 : 8)} y={surf(x as number) - 34} anchor={(x as number) < CX ? 'end' : 'start'} size={12.5} bold>{l}</T>
          </g>
        ))}
        <T x={CX} y={316} anchor="middle" size={13} bold color={eve ? C.resist : C.signal}>{k.verdict}</T>
      </Diagram>
      <div style={{ margin: '-6px 0 14px' }}>
        <Choice label="Kind of TEP" value={kind} onChange={setKind} options={[{ value: 'afternoon', label: 'Afternoon TEP' }, { value: 'evening', label: 'Evening TEP' }]} />
      </div>
    </>
  )
}
