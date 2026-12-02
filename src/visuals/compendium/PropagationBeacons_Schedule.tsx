import { useState } from 'react'
import { C, Choice, Controls, Diagram, Ln, Slider, T } from '../kit'

// From the published NCDXF/IARU schedule, ncdxf.org/beacon/beaconschedule.html. Not live status.
const BEACONS = [
  { call: '4U1UN', loc: 'United Nations' }, { call: 'VE8AT', loc: 'Canada' }, { call: 'W6WX', loc: 'United States' },
  { call: 'KH6RS', loc: 'Hawaii' }, { call: 'ZL6B', loc: 'New Zealand' }, { call: 'VK6RBP', loc: 'Australia' },
  { call: 'JA2IGY', loc: 'Japan' }, { call: 'RR9O', loc: 'Russia' }, { call: 'VR2B', loc: 'Hong Kong' },
  { call: '4S7B', loc: 'Sri Lanka' }, { call: 'ZS6DN', loc: 'South Africa' }, { call: '5Z4B', loc: 'Kenya' },
  { call: '4X6TU', loc: 'Israel' }, { call: 'OH2B', loc: 'Finland' }, { call: 'CS3B', loc: 'Madeira' },
  { call: 'LU4AA', loc: 'Argentina' }, { call: 'OA4B', loc: 'Peru' }, { call: 'YV5B', loc: 'Venezuela' },
]
const BANDS = [
  { mhz: '14.100', m: '20 m' }, { mhz: '18.110', m: '17 m' }, { mhz: '21.150', m: '15 m' },
  { mhz: '24.930', m: '12 m' }, { mhz: '28.200', m: '10 m' },
]
const clock = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`
const at = (slot: number, band: number) => BEACONS[(slot - band + 18) % 18]
const slotOf = (sec: number) => Math.floor((sec % 180) / 10)
// The site forces diagrams to 520px on phones. This one may shrink: the result is also in the card below.
const fit = (el: SVGSVGElement | null) => { if (el) el.style.minWidth = '0' }

const CX = 124, CY = 142, R0 = 66, R1 = 98
function wedge(i: number) {
  const span = (Math.PI * 2) / 18, gap = 0.055
  const a0 = -Math.PI / 2 + i * span - span / 2 + gap / 2
  const a1 = a0 + span - gap
  const p = (r: number, a: number) => `${(CX + r * Math.cos(a)).toFixed(1)},${(CY + r * Math.sin(a)).toFixed(1)}`
  return `M${p(R1, a0)}A${R1},${R1} 0 0 1 ${p(R1, a1)}L${p(R0, a1)}A${R0},${R0} 0 0 0 ${p(R0, a0)}Z`
}

/** Published NCDXF/IARU schedule: which beacon each band carries in the current 10-second slot. */
export function PropagationBeacons_Schedule() {
  const [band, setBand] = useState(0)
  const [t, setT] = useState(0)
  const slot = slotOf(t)
  const here = at(slot, band)
  const nxt = at((slot + 1) % 18, band)
  const step = (d: number) => setT((s) => (s + d + 3600) % 3600)
  const heard = BANDS.map((row, i) => `${row.mhz} megahertz ${at(slot, i).call}, ${at(slot, i).loc}`).join('; ')
  const title = `Published NCDXF/IARU schedule at ${clock(t)} past the hour UTC: on ${BANDS[band].mhz} megahertz ${here.call}, ${here.loc}, is sending. The five frequencies carry ${heard}.`
  return (
    <>
      <Diagram w={640} h={272} svgRef={fit} title={title} caption="Published schedule, as an example. Not live: some beacons are off the air at any time.">
        {BEACONS.map((_, i) => <path key={i} d={wedge(i)} fill={i === slot ? C.signal : C.fill2} stroke={i === slot ? C.signal : C.muted} strokeWidth={i === slot ? 2 : 1.5} />)}
        <T x={CX} y={22} anchor="middle" size={13} bold color={C.muted}>18 slots, 3 minutes</T>
        <T x={CX} y={CY - 18} anchor="middle" size={24} bold mono>{clock(t)}</T>
        <T x={CX} y={CY + 8} anchor="middle" size={13} color={C.muted}>past the hour</T>
        <T x={CX} y={CY + 28} anchor="middle" size={13} bold color={C.signal}>{`slot ${slot + 1} of 18`}</T>
        <T x={250} y={22} size={13} bold color={C.muted}>Sending in this slot (MHz)</T>
        <Ln x1={236} y1={36} x2={236} y2={252} color={C.fill2} width={2} dash="4 6" />
        {BANDS.map((row, i) => {
          const b = at(slot, i), y = 40 + i * 44, on = i === band
          return (
            <g key={row.mhz}>
              <rect x={250} y={y} width={370} height={38} rx={8} fill={on ? C.signal : C.fill} fillOpacity={on ? 0.16 : 1} stroke={on ? C.signal : C.muted} strokeWidth={on ? 2.5 : 1.5} />
              <T x={264} y={y + 19} size={17} mono>{row.mhz}</T>
              <T x={360} y={y + 19} size={18} bold color={on ? C.signal : C.ink}>{b.call}</T>
              <T x={606} y={y + 19} anchor="end" size={15} color={C.muted}>{b.loc}</T>
            </g>
          )
        })}
      </Diagram>
      <div aria-live="polite" style={{ margin: '-4px 0 12px', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: 'var(--r-sm)', background: 'var(--surface-2)', color: 'var(--ink)' }}>
        <output style={{ display: 'block', fontSize: 16, lineHeight: 1.45 }}>{`${BANDS[band].mhz} MHz, ${clock(t)} past the hour (UTC): ${here.call}, ${here.loc}. Next slot: ${nxt.call}, ${nxt.loc}.`}</output>
      </div>
      <div style={{ margin: '0 0 8px' }}>
        <span className="ctl-label" style={{ display: 'block', marginBottom: 6 }}>Band</span>
        <Choice label="Band" value={band} onChange={setBand} options={BANDS.map((row, i) => ({ value: i, label: `${row.m} · ${row.mhz}` }))} />
      </div>
      <Controls>
        <Slider label="UTC time past the hour" value={t} min={0} max={3590} step={10} onChange={(v) => setT(Math.round(v / 10) * 10)} format={clock} color="var(--d-signal)" />
        <div>
          <span className="ctl-label" style={{ display: 'block', marginBottom: 6 }}>10-second slot</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="btn" onClick={() => step(-10)}>Previous</button>
            <button type="button" className="btn" onClick={() => step(10)}>Next</button>
          </div>
        </div>
      </Controls>
    </>
  )
}
