import { useState } from 'react'
import { C, Choice, Diagram, Ln, T } from '../kit'

type Mode = 'cw' | 'data' | 'ssb' | 'fm'

const F0 = 28.0, F1 = 28.6, X0 = 40, X1 = 600
const px = (f: number) => X0 + ((f - F0) / (F1 - F0)) * (X1 - X0)

// Technician segments by mode: 47 CFR 97.301(e), 97.305(a) and (c), 97.307(f)(10), as of November 2026.
const RULE: Record<Mode, { name: string; segs: [number, number][]; verdict: string }> = {
  cw: { name: 'CW', segs: [[28.0, 28.5]], verdict: 'CW: anywhere from 28.0 to 28.5 MHz. The plan keeps it near the bottom.' },
  data: { name: 'data', segs: [[28.0, 28.3]], verdict: 'Data: 28.0 to 28.3 MHz. The plan\'s RTTY and data sit at 28.07 to 28.15 MHz.' },
  ssb: { name: 'SSB voice', segs: [[28.3, 28.5]], verdict: 'SSB voice: 28.3 to 28.5 MHz only, the one HF voice segment you get.' },
  fm: { name: 'FM or AM', segs: [], verdict: 'FM and AM: not for a Technician on 10 m. Voice must be SSB.' },
}

// ARRL band plan, 10 m, simplified to the part drawn (the phone segment runs on to 29.3 MHz).
const PLAN: { a: number; b: number; label: string; kind: Mode | 'beacon' }[] = [
  { a: 28.0, b: 28.07, label: 'CW', kind: 'cw' },
  { a: 28.07, b: 28.15, label: 'data', kind: 'data' },
  { a: 28.15, b: 28.19, label: 'CW', kind: 'cw' },
  { a: 28.2, b: 28.3, label: 'beacons', kind: 'beacon' },
  { a: 28.3, b: 28.6, label: 'phone', kind: 'ssb' },
]

/** Where a Technician may transmit each mode on 10 m: the FCC rule row above, the voluntary ARRL band plan below. */
export function TenMetersForTechnicians_Modes() {
  const [mode, setMode] = useState<Mode>('ssb')
  const r = RULE[mode]
  const khz = Math.round(r.segs.reduce((n, [a, b]) => n + (b - a), 0) * 1000)
  const where = r.segs.map(([a, b]) => `${a.toFixed(1)} to ${b.toFixed(1)} megahertz`).join(', ')
  return (
    <>
      <Diagram w={640} h={232}
        title={`Technician ${r.name} on 10 meters: ${khz ? `allowed from ${where}, ${khz} kilohertz in all, at up to 200 watts PEP` : 'not allowed anywhere on the band'}. Above 28.5 megahertz needs a General license or higher.`}
        caption="Simplified from 47 CFR 97.301, 97.305 and 97.307 and the ARRL band plan. The plan is voluntary.">
        <T x={X0} y={24} size={13} bold color={C.good}>FCC rule for a Technician</T>
        <rect x={px(28.0)} y={36} width={px(28.5) - px(28.0)} height={30} rx={3} fill={C.fill2} stroke={C.muted} strokeWidth={1.5} />
        {r.segs.map(([a, b]) => (
          <g key={a}>
            <rect x={px(a)} y={36} width={px(b) - px(a)} height={30} rx={3} fill={C.good} fillOpacity={0.3} stroke={C.good} strokeWidth={2} />
            <T x={(px(a) + px(b)) / 2} y={51} anchor="middle" size={12.5} bold>{a.toFixed(1)} to {b.toFixed(1)} MHz, {khz} kHz</T>
          </g>
        ))}
        {!khz && <T x={(px(28.0) + px(28.5)) / 2} y={51} anchor="middle" size={12.5} bold color={C.bad}>no FM or AM for a Technician here</T>}
        <rect x={px(28.5)} y={36} width={px(F1) - px(28.5)} height={30} rx={3} fill={C.fill} stroke={C.muted} strokeWidth={1.5} strokeDasharray="4 4" />
        <T x={(px(28.5) + px(F1)) / 2} y={51} anchor="middle" size={12} color={C.muted}>General+</T>

        <T x={X0} y={88} size={13} bold color={C.signal}>ARRL band plan (voluntary)</T>
        {PLAN.map((p) => {
          const on = p.kind === mode
          const col = p.kind === 'beacon' ? C.power : on ? C.signal : C.muted
          return (
            <g key={p.a}>
              <rect x={px(p.a)} y={100} width={px(p.b) - px(p.a)} height={30} rx={3} fill={col} fillOpacity={on || p.kind === 'beacon' ? 0.3 : 0.1} stroke={col} strokeWidth={on ? 2.5 : 1.5} />
              <T x={(px(p.a) + px(p.b)) / 2} y={115} anchor="middle" size={12.5} bold={on || p.kind === 'beacon'} color={on ? C.ink : p.kind === 'beacon' ? C.power : C.muted}>{p.label}</T>
            </g>
          )
        })}

        {[28.0, 28.1, 28.2, 28.3, 28.4, 28.5, 28.6].map((f) => (
          <g key={f}>
            <Ln x1={px(f)} y1={134} x2={px(f)} y2={142} color={C.muted} width={1.5} />
            <T x={px(f)} y={154} anchor="middle" size={12} mono color={C.muted}>{f.toFixed(1)}</T>
          </g>
        ))}
        <T x={X1} y={172} anchor="end" size={12} color={C.muted}>MHz</T>

        <T x={X0} y={192} size={14} bold color={khz ? C.ink : C.bad}>{r.verdict}</T>
        {khz > 0 && <T x={X0} y={214} size={12.5} color={C.muted}>Power: up to 200 W PEP on all of 28.0 to 28.5 MHz (97.313(c)(2)).</T>}
      </Diagram>
      <div style={{ margin: '-6px 0 14px' }}>
        <Choice label="Mode" value={mode} onChange={setMode} options={[{ value: 'cw', label: 'CW' }, { value: 'data', label: 'Data' }, { value: 'ssb', label: 'SSB voice' }, { value: 'fm', label: 'FM or AM' }]} />
      </div>
    </>
  )
}
