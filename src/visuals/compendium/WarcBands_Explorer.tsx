import { useEffect, useState } from 'react'
import { C, Choice, Diagram, Ln, T, fmt } from '../kit'

// US rules: 47 CFR 97.301, 97.303, 97.305 and 97.313, as of December 2026. Frequencies in MHz.
const BANDS = [
  { id: '30', lo: 10.1, split: null, hi: 10.15, power: 200 },
  { id: '17', lo: 18.068, split: 18.11, hi: 18.168, power: 1500 },
  { id: '12', lo: 24.89, split: 24.93, hi: 24.99, power: 1500 },
]
const CLASSIC = [{ id: '40', f: 7.15 }, { id: '20', f: 14.175 }, { id: '15', f: 21.225 }, { id: '10', f: 28.85 }]
const mhz = (f: number) => f.toFixed(3)

/** WARC Band Explorer: switch among 30 m, 17 m and 12 m to compare their place on HF, US operating limits and approximate dipole lengths. */
export function WarcBands_Explorer() {
  const [sel, setSel] = useState('17')
  const [n, setN] = useState(false)
  useEffect(() => {
    const mq = matchMedia('(max-width: 640px)'), on = () => setN(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  const b = BANDS.find((v) => v.id === sel)!
  const W = n ? 360 : 640, X0 = n ? 14 : 24, X1 = W - X0
  const sx = (f: number) => X0 + 18 + ((f - 6.5) / 23.5) * (X1 - X0 - 36)
  const center = (b.lo + b.hi) / 2
  const width = Math.round((b.hi - b.lo) * 1000)
  const cut = b.split === null ? X1 : X0 + ((b.split - b.lo) / (b.hi - b.lo)) * (X1 - X0)
  const ft = 468 / center
  const power = b.power.toLocaleString('en-US')
  const status = b.split === null ? 'Secondary' : 'Primary'
  const specs = [
    { label: 'Power limit', value: `${power} W PEP`, color: C.power },
    { label: 'Status', value: status, color: C.ink },
    { label: 'License', value: 'General / Adv / Extra', color: C.ink },
  ]
  const licW = n ? 138 : (X1 - X0 - 22) / 3, sideW = n ? (X1 - X0 - 12 - licW) / 2 : licW
  const badgeW = n ? 132 : 156
  const dipoleW = (n ? 150 : 220) * ft / (468 / 10.125)
  const dipoleC = X1 - (n ? 75 : 110)
  const barH = n ? 54 : 46
  return (
    <>
      <Diagram w={W} h={n ? 378 : 372} svgRef={(el) => { if (el) el.style.minWidth = n ? '0px' : '' }}
        title={`WARC Band Explorer: ${b.id} meters, ${mhz(b.lo)} to ${mhz(b.hi)} megahertz. ${b.split === null ? 'The entire band allows only CW, RTTY and data, with no phone or image.' : `CW, RTTY and data below ${mhz(b.split)} megahertz; phone, image and CW above it.`} Maximum ${power} watts PEP, ${status.toLowerCase()} allocation, General and Extra licenses. Major contests avoid this band. An approximate half-wave dipole is ${ft.toFixed(1)} feet long.`}
        caption="US rules; selected band expanded to full width. Dipole lengths are approximate.">
        <T x={X0} y={24} size={n ? 13 : 16} bold color={C.muted}>{n ? 'HF frequency →' : 'HF spectrum, increasing frequency →'}</T>
        <rect x={X1 - badgeW} y={10} width={badgeW} height={30} rx={15} fill={C.good} fillOpacity={0.14} stroke={C.good} strokeWidth={1.5} />
        <T x={X1 - badgeW / 2} y={25} size={n ? 13 : 15} bold color={C.good} anchor="middle">No major contests</T>

        <Ln x1={X0} y1={78} x2={X1} y2={78} color={C.muted} width={1.5} />
        {CLASSIC.map((c) => (
          <g key={c.id}>
            <Ln x1={sx(c.f)} y1={73} x2={sx(c.f)} y2={84} color={C.muted} width={2} />
            <T x={sx(c.f)} y={102} size={n ? 13 : 16} color={C.muted} anchor="middle">{c.id} m</T>
          </g>
        ))}
        {BANDS.map((v) => {
          const on = v.id === sel, x = sx((v.lo + v.hi) / 2)
          return (
            <g key={v.id}>
              <T x={x} y={54} size={n ? 13 : 16} bold color={on ? C.signal : C.ink} anchor="middle">{v.id} m</T>
              <circle cx={x} cy={78} r={on ? 7 : 5} fill={on ? C.signal : C.bg} stroke={on ? C.bg : C.signal} strokeWidth={2} />
            </g>
          )
        })}

        <T x={X0} y={136} size={n ? 14 : 18} bold mono>{mhz(b.lo)}–{mhz(b.hi)} MHz</T>
        <T x={X1} y={136} size={n ? 12.5 : 16} color={C.muted} anchor="end">{width} kHz{n ? '' : ' wide'}</T>
        <rect x={X0} y={153} width={cut - X0} height={barH} rx={5} fill={C.signal} fillOpacity={0.18} stroke={C.signal} strokeWidth={2} />
        {b.split !== null && <rect x={cut} y={153} width={X1 - cut} height={barH} rx={5} fill={C.resist} fillOpacity={0.18} stroke={C.resist} strokeWidth={2} />}
        {n ? (
          <>
            <T x={(X0 + cut) / 2} y={170} size={13} bold anchor="middle">{b.split === null ? 'CW, RTTY and data only' : 'CW, RTTY'}</T>
            <T x={(X0 + cut) / 2} y={190} size={13} bold anchor="middle">{b.split === null ? 'No phone or image' : 'and data'}</T>
            {b.split !== null && <>
              <T x={(cut + X1) / 2} y={170} size={13} bold anchor="middle">Phone, image</T>
              <T x={(cut + X1) / 2} y={190} size={13} bold anchor="middle">and CW</T>
            </>}
          </>
        ) : b.split === null ? (
          <T x={(X0 + X1) / 2} y={176} size={17} bold anchor="middle">CW, RTTY and data only · no phone or image</T>
        ) : (
          <>
            <T x={(X0 + cut) / 2} y={176} size={16} bold anchor="middle">CW, RTTY and data</T>
            <T x={(cut + X1) / 2} y={176} size={16} bold anchor="middle">Phone, image and CW</T>
          </>
        )}
        <T x={X0} y={153 + barH + 19} size={n ? 12.5 : 15} mono color={C.muted}>{mhz(b.lo)}</T>
        {b.split !== null && <T x={cut} y={153 + barH + 19} size={n ? 12.5 : 15} mono color={C.muted} anchor="middle">{mhz(b.split)}</T>}
        <T x={X1} y={153 + barH + 19} size={n ? 12.5 : 15} mono color={C.muted} anchor="end">{mhz(b.hi)}</T>

        {specs.map((s, i) => {
          const x = X0 + i * (sideW + (n ? 6 : 11)), y = n ? 244 : 238, cardW = i === 2 ? licW : sideW
          return (
            <g key={s.label}>
              <rect x={x} y={y} width={cardW} height={60} rx={10} fill={C.fill} />
              <T x={x + cardW / 2} y={y + 17} size={n ? 12.5 : 14} color={C.muted} anchor="middle">{s.label}</T>
              <T x={x + cardW / 2} y={y + 41} size={n ? 12.5 : 18} bold color={s.color} anchor="middle">{s.value}</T>
            </g>
          )
        })}

        <g transform={n ? 'translate(0 4)' : undefined}>
          <T x={X0} y={322} size={n ? 13 : 15} bold>{n ? 'Approx. half-wave dipole' : 'Approximate half-wave dipole'}</T>
          <T x={X1} y={322} size={n ? 13 : 17} bold mono anchor="end">{ft.toFixed(1)} ft ({fmt(ft * 0.3048, 2)} m)</T>
          <T x={X0} y={350} size={n ? 12 : 15} mono color={C.muted}>468 ÷ {fmt(center, 5)} ≈ {ft.toFixed(1)} ft</T>
          <Ln x1={dipoleC - dipoleW / 2} y1={350} x2={dipoleC - 8} y2={350} color={C.signal} width={3} />
          <Ln x1={dipoleC + 8} y1={350} x2={dipoleC + dipoleW / 2} y2={350} color={C.signal} width={3} />
          <circle cx={dipoleC} cy={350} r={4.5} fill={C.power} />
        </g>
      </Diagram>
      <div style={{ margin: '-6px 0 14px' }}>
        <Choice label="WARC band" value={sel} onChange={setSel} options={BANDS.map((v) => ({ value: v.id, label: `${v.id} m` }))} />
      </div>
    </>
  )
}
