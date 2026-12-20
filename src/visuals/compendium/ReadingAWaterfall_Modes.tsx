import { useEffect, useState, type ReactNode } from 'react'
import { C, Choice, Controls, Diagram, Ln, T } from '../kit'
type Mode = 'cw' | 'ssb' | 'rtty' | 'ft8'
const MODES: { id: Mode; label: string }[] = [{ id: 'cw', label: 'CW' }, { id: 'ssb', label: 'SSB' }, { id: 'rtty', label: 'RTTY' }, { id: 'ft8', label: 'FT8' }]
// Illustrative drawing of one station's signal in the audio passband, 0 to 3000 Hz. Widths follow the site's mode pages:
// CW a thin keyed line, SSB voice about 2.4 to 3 kHz, RTTY mark and space 170 Hz apart, FT8 8 tones spanning about 50 Hz.
const INFO: Record<Mode, { name: string; look: string[]; spot: string }> = {
  cw: { name: 'CW', look: ['A thin line that breaks into', 'dots and dashes as it is keyed.'], spot: 'Clean CW: one thin trace with keying gaps' },
  ssb: { name: 'SSB voice', look: ['A ragged band about 2.4 to 3 kHz', 'wide that flickers with the speech.'], spot: 'Clean SSB: a ragged band about 2.4 to 3 kHz wide' },
  rtty: { name: 'RTTY', look: ['Two narrow traces, mark and space,', '170 Hz apart, swapping as bits change.'], spot: 'Clean RTTY: two traces 170 Hz apart' },
  ft8: { name: 'FT8', look: ['Narrow blocks about 50 Hz wide in', '15-second slots, staggered by station.'], spot: 'Clean FT8: narrow 15-second blocks, staggered' },
}
const OVER = 'Overdriven: extra lines beside the signal'
const SPAN = 3500, ROWS = 36
const hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s) }
// Deterministic ±1 wobble so speech looks ragged rather than a solid block.
const wob = (r: number, k: number) => (hash(r, k) - 0.5) * 2

// Signal level 0..1 at frequency f (Hz) in row r (0 = newest). Each row is 1.25 s, so 12 rows make one 15 s FT8 slot.
function level(m: Mode, f: number, r: number, over: boolean): number {
  let v = 0
  if (m === 'cw') {
    const on = [1, 1, 1, 0, 1, 0, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1, 0, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1][r] === 1
    const d = Math.abs(f - 700)
    if (on) v = d < 22 ? 0.95 : d < 50 ? 0.45 : 0
    if (over && on) for (const k of [1, 2, 3]) if (Math.abs(d - 110 * k) < 14) v = Math.max(v, 0.55 - 0.1 * k)
  } else if (m === 'ssb') {
    // USB voice above the 1000 Hz dial: talk, a pause, talk again.
    const talk = !(r >= 14 && r <= 17)
    const lo = 590 + 40 * wob(r, 1), hi = 3050 + 90 * wob(r, 2)
    const env = 0.52 + 0.1 * Math.sin((f - 500) / 330) + 0.06 * wob(Math.floor(f / 130), r)
    if (talk && f > lo && f < hi) v = env * (0.6 + 0.4 * hash(Math.floor(f / 130), r + 3)) * (0.75 + 0.25 * hash(r, 5))
    if (over && talk) {
      const dl = 420 - f, dh = f - 3150
      if (dl > 50) v = Math.max(v, 0.5 * Math.exp(-dl / 330) * (0.55 + 0.45 * hash(Math.round(f / 45), r)))
      if (dh > 50) v = Math.max(v, 0.45 * Math.exp(-dh / 330) * (0.55 + 0.45 * hash(Math.round(f / 45), r + 9)))
    }
  } else if (m === 'rtty') {
    const mark = hash(r, 11) > 0.45
    for (const [tone, on] of [[1400, mark], [1570, !mark]] as const) {
      const d = Math.abs(f - tone)
      const a = on ? 0.95 : 0.5
      if (d < 16) v = Math.max(v, a); else if (d < 34) v = Math.max(v, a * 0.4)
    }
    if (over) for (const k of [-3, -2, -1, 1, 2, 3]) for (const c of [1400 + 170 * k, 1570 + 170 * k]) {
      const d = Math.abs(f - c)
      if (d < 15) v = Math.max(v, 0.62 - 0.1 * Math.abs(k))
    }
  } else {
    // Three stations: A and B share even slots, C answers in the odd slots.
    const slot = Math.floor(r / 12), inTx = r % 12 < 11
    const st: [number, boolean][] = [[600, slot % 2 === 0], [1500, slot % 2 === 0], [2350, slot % 2 === 1]]
    for (const [base, tx] of st) {
      if (!tx || !inTx) continue
      if (f >= base - 4 && f <= base + 54) v = Math.max(v, 0.62 + 0.33 * hash(Math.floor((f - base) / 6.25), r))
      if (over) for (const k of [-3, -2, -1, 1, 2, 3]) {
        const c = base + 25 + 50 * k
        if (Math.abs(f - c) < 9) v = Math.max(v, 0.5 - 0.08 * Math.abs(k))
      }
    }
  }
  return v
}
// Phone layout (site breakpoint 640 px): a 360-wide canvas, so nothing scrolls sideways.
function useNarrow() {
  const [n, setN] = useState(false)
  useEffect(() => { const mq = matchMedia('(max-width: 640px)'), on = () => setN(mq.matches); on(); mq.addEventListener('change', on); return () => mq.removeEventListener('change', on) }, [])
  return n
}
const grp = (label: string, node: ReactNode) => <div><span className="ctl-label" style={{ display: 'block', marginBottom: 6 }}>{label}</span>{node}</div>
/** An illustrative spectrum and waterfall of one station in CW, SSB, RTTY or FT8, with an overdrive switch that adds lines beside the signal. */
export function ReadingAWaterfall_Modes() {
  const [mode, setMode] = useState<Mode>('rtty'), [drive, setDrive] = useState<'clean' | 'over'>('clean')
  const n = useNarrow(), over = drive === 'over', info = INFO[mode]
  const W = n ? 360 : 640, X0 = n ? 40 : 64, X1 = W - (n ? 14 : 24), PW = X1 - X0
  const fx = (f: number) => X0 + (f / SPAN) * PW
  const ST = 40, SB = n ? 100 : 104, WT = SB + 10, RH = n ? 4.6 : 4.8, WH = ROWS * RH, WB = WT + WH
  const COLS = n ? 150 : 224, cwpx = PW / COLS
  const lv = (c: number, r: number) => { const f = ((c + 0.5) / COLS) * SPAN; return Math.min(1, 0.05 + 0.09 * hash(c, r) + level(mode, f, r, over)) }
  const spec = Array.from({ length: COLS }, (_, c) => `${(X0 + (c + 0.5) * cwpx).toFixed(1)},${(SB - lv(c, 0) * (SB - ST)).toFixed(1)}`).join(' ')
  const cells: ReactNode[] = []
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) cells.push(<rect key={r * COLS + c} x={(X0 + c * cwpx).toFixed(1)} y={(WT + r * RH).toFixed(1)} width={(cwpx + 0.3).toFixed(1)} height={(RH + 0.3).toFixed(1)} fill={C.signal} fillOpacity={lv(c, r).toFixed(2)} />)
  const ticks = [0, 500, 1000, 1500, 2000, 2500, 3000, 3500]
  const status = over ? OVER : info.spot
  const lookY = WB + 34, stY = n ? lookY + 62 : lookY + 26
  return (
    <>
      <Diagram w={W} h={stY + 16} svgRef={(el) => { if (el) el.style.minWidth = n ? '0px' : '' }}
        title={`Illustrative spectrum and waterfall of a ${info.name} signal${over ? ', overdriven: extra lines appear on either side of the signal' : ''}. Frequency runs across from 0 to 3500 hertz, time runs down the waterfall with the newest line at the top, and brighter color means a stronger signal. ${info.look.join(' ')}`}
        caption="Illustrative drawing, not a live receiver. Frequency across, time down, brighter means stronger.">
        <T x={X0} y={18} size={13} bold color={C.muted}>Spectrum: strength right now</T>
        <T x={X1} y={18} size={12} anchor="end" color={C.muted}>frequency (Hz) →</T>
        <rect x={X0} y={ST} width={PW} height={SB - ST} fill={C.fill} stroke={C.muted} strokeWidth={1} />
        <polyline points={spec} fill="none" stroke={C.signal} strokeWidth={1.6} strokeLinejoin="round" />
        <rect x={X0} y={WT} width={PW} height={WH} fill={C.fill} stroke={C.muted} strokeWidth={1} />
        {cells}
        <Ln x1={X0 - 12} y1={WT + 4} x2={X0 - 12} y2={WB - 4} color={C.muted} width={1.5} arrow />
        <T x={X0 - 24} y={(WT + WB) / 2} size={12} color={C.muted} anchor="middle" transform={`rotate(-90 ${X0 - 24} ${(WT + WB) / 2})`}>time, newest at top</T>
        {ticks.map((f) => <g key={f}><Ln x1={fx(f)} y1={WB} x2={fx(f)} y2={WB + 4} color={C.muted} width={1} /><T x={fx(f)} y={WB + 14} size={12} mono anchor="middle" color={C.muted}>{(n ? f % 1000 !== 0 : f % 500 !== 0) ? '' : f}</T></g>)}
        {n ? <>
          <T x={X0} y={lookY} size={13} bold color={C.signal}>{info.name}</T>
          <T x={X0} y={lookY + 19} size={12.5}>{info.look[0]}</T>
          <T x={X0} y={lookY + 37} size={12.5}>{info.look[1]}</T>
        </> : <>
          <T x={X0} y={lookY} size={13} bold color={C.signal}>{info.name}</T>
          <T x={X0 + 86} y={lookY} size={12.5}>{info.look.join(' ')}</T>
        </>}
        <T x={X0} y={stY} size={13} bold color={over ? C.bad : C.good}>{status}</T>
      </Diagram>
      <Controls>
        {grp('Mode', <Choice label="Mode" value={mode} onChange={setMode} options={MODES.map((m) => ({ value: m.id, label: m.label }))} />)}
        {grp('Transmit level', <Choice label="Transmit level" value={drive} onChange={setDrive} options={[{ value: 'clean', label: 'Clean' }, { value: 'over', label: 'Overdriven' }]} />)}
      </Controls>
    </>
  )
}
