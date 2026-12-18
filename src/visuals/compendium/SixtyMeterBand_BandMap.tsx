import { useEffect, useState, type ReactNode } from 'react'
import { C, Choice, Controls, Diagram, Ln, Readout, Slider, T, fmt } from '../kit'

// US 60 m, 47 CFR 97.303(h) and 97.313(i), as of December 2026: four channels and the 5351.5-5366.5 kHz segment.
const CENTERS = [5332, 5348, 5373, 5405], SEG: [number, number] = [5351.5, 5366.5], MAX_BW = 2.8
const PLACES = ['5332', '5348', 'seg', '5373', '5405']
type Mode = 'usb' | 'cw' | 'data'
const MODE: Record<Mode, string> = { usb: 'USB', cw: 'CW', data: 'data' }
// Illustrative occupied widths for the drawing (kHz); the signal-width slider is not used for CW, which is far narrower.
const CW_DRAW = 0.3
// Phone layout (site breakpoint 640 px): a 360-wide canvas, so nothing scrolls sideways.
function useNarrow() {
  const [n, setN] = useState(false)
  useEffect(() => { const mq = matchMedia('(max-width: 640px)'), on = () => setN(mq.matches); on(); mq.addEventListener('change', on); return () => mq.removeEventListener('change', on) }, [])
  return n
}
const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => (Math.round(v * 100) / 100).toFixed(2).replace(/0$/, '')
const pw = (v: number) => fmt(v, 3) + ' W'
const grp = (label: string, node: ReactNode) => <div><span className="ctl-label" style={{ display: 'block', marginBottom: 6 }}>{label}</span>{node}</div>

/** US 60 m band map: pick a 100 W channel or tune the 9.15 W segment, choose a mode and width, and set PEP and antenna gain to check dial frequency, edges and ERP. */
export function SixtyMeterBand_BandMap() {
  const [place, setPlace] = useState('5332'), [mode, setMode] = useState<Mode>('usb'), [tune, setTune] = useState(5357)
  const [bwSet, setBw] = useState(2.4), [pep, setPep] = useState(100), [gain, setGain] = useState(0), [unit, setUnit] = useState<'dBd' | 'dBi'>('dBd')
  const n = useNarrow()
  const seg = place === 'seg', center = seg ? 0 : Number(place), limit = seg ? 9.15 : 100
  const cw = mode === 'cw', bw = cw ? CW_DRAW : bwSet
  const dial = seg ? tune : cw ? center : center - 1.5
  const [lo, hi] = cw ? [dial - bw / 2, dial + bw / 2] : [dial, dial + bw]
  const dbd = unit === 'dBi' ? gain - 2.15 : gain, ratio = 10 ** (dbd / 10), erp = pep * ratio, eirp = erp * 10 ** 0.215
  const wide = !cw && bw > MAX_BW + 1e-9
  const outLo = seg && lo < SEG[0] - 1e-9, outHi = seg && hi > SEG[1] + 1e-9, over = erp > limit + 1e-9
  const ok = !wide && !outLo && !outHi && !over
  const why = [wide && 'wider than 2.8 kHz', outLo && 'crosses 5351.5 kHz', outHi && 'crosses 5366.5 kHz', over && 'over ' + limit + ' W ERP'].filter(Boolean).join('; ')
  const W = n ? 360 : 640, X0 = n ? 16 : 30, X1 = W - X0
  const mx = (f: number) => X0 + ((f - 5326) / 84) * (X1 - X0)
  const z0 = seg ? 5349 : center - 3.5, z1 = seg ? 5370.5 : center + 3.5, zx = (f: number) => X0 + ((f - z0) / (z1 - z0)) * (X1 - X0)
  const MY = n ? 62 : 60, ZT = n ? 128 : 124, ZY = ZT + (n ? 52 : 36), ZH = 34
  const sig = ok ? C.signal : C.bad
  const ticks = seg ? [5351.5, 5355, 5359, 5363, 5366.5] : [center - 3, center - 1.5, center, center + 1.5, center + 3]
  const erpLine = 'ERP ' + fmt(pep, 4) + ' × ' + fmt(ratio, 3) + ' = ' + pw(erp) + ' (limit ' + limit + ' W)'
  const whyParts = why ? why.split('; ') : []
  const whyLines = whyParts.length > 2 ? [whyParts.slice(0, 2).join('; '), ...whyParts.slice(2)] : [why]
  const dy = n && whyLines.length > 1 ? 22 : 0
  const switchUnit = (u: 'dBd' | 'dBi') => { if (u === unit) return; setGain(Math.min(12, Math.max(-10, Math.round((gain + (u === 'dBi' ? 2.15 : -2.15)) * 20) / 20))); setUnit(u) }
  const widthText = cw ? 'CW, drawn about ' + f1(CW_DRAW) + ' kHz wide' : f1(bw) + ' kHz wide (max 2.8)'
  return (
    <>
      <Diagram w={W} h={n ? 408 + dy : 326} svgRef={(el) => { if (el) el.style.minWidth = n ? '0px' : '' }}
        title={'60 meter band: ' + (seg ? 'tuned in the 5351.5 to 5366.5 kilohertz segment, limit 9.15 watts ERP' : 'channel centered on ' + center + ' kilohertz, limit 100 watts ERP') + '. ' + MODE[mode] + ' dial ' + f1(dial) + ' kilohertz; signal from ' + f1(lo) + ' to ' + f1(hi) + ' kilohertz. ERP ' + pw(erp) + ' from ' + pep + ' watts PEP and ' + fmt(gain, 3) + ' ' + unit + '. ' + (ok ? 'Within the limits.' : 'Not within the limits: ' + why + '.')}
        caption="Frequencies in kHz. USB and data are drawn upward from the dial. Shaded channels span center −1.5 to +1.3 kHz.">
        <T x={X0} y={n ? 20 : 13} size={13} bold color={C.muted}>The 60 m band, 5330.5 to 5406.4 kHz</T>
        <rect x={mx(5330.5)} y={MY - 12} width={mx(5406.4) - mx(5330.5)} height={24} fill={C.fill} stroke={C.muted} strokeWidth={1} />
        {CENTERS.map((c) => <g key={c}>
          <rect x={mx(c - 1.5)} y={MY - 12} width={mx(c + 1.3) - mx(c - 1.5)} height={24} fill={C.good} fillOpacity={String(c) === place ? 0.55 : 0.22} stroke={C.good} strokeWidth={String(c) === place ? 2.5 : 1.2} />
          <T x={mx(c)} y={MY - 22} size={12} mono anchor="middle" bold={String(c) === place} color={String(c) === place ? C.ink : C.muted}>{n && String(c) !== place ? '' : c}</T></g>)}
        <rect x={mx(SEG[0])} y={MY - 12} width={mx(SEG[1]) - mx(SEG[0])} height={24} fill={C.resist} fillOpacity={seg ? 0.55 : 0.22} stroke={C.resist} strokeWidth={seg ? 2.5 : 1.2} />
        {(!n || seg) && <T x={mx(5359)} y={MY - 22} size={12} mono anchor="middle" bold={seg} color={seg ? C.ink : C.muted}>5351.5–5366.5</T>}
        <Ln x1={mx(dial)} y1={MY - 14} x2={mx(dial)} y2={MY + 14} color={C.ink} width={2} />
        <T x={X0} y={MY + 26} size={12} color={C.good}>green: 100 W ERP channels</T>
        <T x={X1} y={MY + 26} size={12} anchor="end" color={C.resist}>amber: 9.15 W ERP segment</T>
        <T x={X0} y={n ? ZT - 10 : ZT} size={13} bold color={seg ? C.resist : C.good}>{seg ? '9.15 W ERP segment, zoomed in' : 'Channel ' + center + ' kHz, zoomed in'}</T>
        {seg ? <>
          <rect x={X0} y={ZY - ZH / 2} width={zx(SEG[0]) - X0} height={ZH} fill={C.fill} /><rect x={zx(SEG[1])} y={ZY - ZH / 2} width={X1 - zx(SEG[1])} height={ZH} fill={C.fill} />
          <rect x={zx(SEG[0])} y={ZY - ZH / 2} width={zx(SEG[1]) - zx(SEG[0])} height={ZH} fill={C.resist} fillOpacity={0.14} />
          {[SEG[0], SEG[1]].map((e) => <Ln key={e} x1={zx(e)} y1={ZY - ZH / 2 - 8} x2={zx(e)} y2={ZY + ZH / 2 + 8} color={C.resist} width={2.5} />)}
        </> : <>
          <rect x={zx(center - 1.5)} y={ZY - ZH / 2} width={zx(center + 1.3) - zx(center - 1.5)} height={ZH} fill={C.good} fillOpacity={0.14} />
          <Ln x1={zx(center)} y1={ZY - ZH / 2 - 8} x2={zx(center)} y2={ZY + ZH / 2 + 8} color={C.muted} width={1.5} dash="4 4" />
          <T x={zx(center)} y={ZY - ZH / 2 - 16} size={12} anchor="middle" color={C.muted}>center {center}</T>
        </>}
        <rect x={zx(lo)} y={ZY - ZH / 2 + 6} width={Math.max(2, zx(hi) - zx(lo))} height={ZH - 12} fill={sig} fillOpacity={0.55} stroke={sig} strokeWidth={1.5} />
        <Ln x1={zx(dial)} y1={ZY - ZH / 2 - 2} x2={zx(dial)} y2={ZY + ZH / 2 + 2} color={C.ink} width={2.5} />
        <T x={zx(dial)} y={ZY + ZH / 2 + 15} size={12} anchor="middle" bold>dial {f1(dial)}</T>
        <Ln x1={X0} y1={ZY + ZH / 2 + 30} x2={X1} y2={ZY + ZH / 2 + 30} color={C.muted} width={1.2} />
        {ticks.map((f) => <g key={f}><Ln x1={zx(f)} y1={ZY + ZH / 2 + 30} x2={zx(f)} y2={ZY + ZH / 2 + 35} color={C.muted} width={1.2} />
          <T x={zx(f)} y={ZY + ZH / 2 + 44} size={12} mono anchor="middle" color={C.muted}>{seg ? f2(f) : f1(f)}</T></g>)}
        <T x={X0} y={n ? 298 : 272} size={13} bold color={ok ? C.good : C.bad}>{ok ? 'Within the 60 m limits' : n ? 'Outside the limits:' : 'Outside the limits: ' + why}</T>
        {n && !ok && whyLines.map((w, i) => <T key={w} x={X0} y={320 + 22 * i} size={13} bold color={C.bad}>{w}</T>)}
        <T x={X0} y={n ? 342 + dy : 294} size={12.5} color={C.muted}>{'signal ' + f1(lo) + ' to ' + f1(hi) + ' kHz, ' + (n && cw ? 'CW, about ' + f1(CW_DRAW) + ' kHz wide' : widthText)}</T>
        <T x={X0} y={n ? 364 + dy : 314} size={12.5} mono color={over ? C.bad : C.ink}>{n ? erpLine : erpLine + '; EIRP ' + pw(eirp)}</T>
        {n && <T x={X0} y={386 + dy} size={12.5} mono color={C.muted}>{'EIRP ' + pw(eirp)}</T>}
      </Diagram>
      <Controls>
        {grp('Where', <Choice label="Where" value={place} onChange={setPlace} options={PLACES.map((p) => ({ value: p, label: p === 'seg' ? '5351.5–5366.5 kHz' : p }))} />)}
        {grp('Mode', <Choice label="Mode" value={mode} onChange={setMode} options={[{ value: 'usb', label: 'USB' }, { value: 'cw', label: 'CW' }, { value: 'data', label: 'Data' }]} />)}
        {seg && <Slider label={cw ? 'CW dial' : 'USB or data dial'} value={tune} min={SEG[0]} max={SEG[1]} step={0.1} onChange={setTune} format={(v) => f1(v) + ' kHz'} color="var(--d-signal)" />}
        {!cw && <Slider label="Signal width" value={bwSet} min={0.2} max={3} step={0.1} onChange={setBw} format={(v) => f1(v) + ' kHz'} color="var(--d-signal)" />}
        <Slider label="Transmitter power, PEP" value={pep} min={1} max={200} step={1} onChange={setPep} format={(v) => v + ' W'} color="var(--d-power)" />
        <Slider label="Antenna gain" value={gain} min={-10} max={12} step={0.05} onChange={setGain} format={(v) => fmt(v, 3) + ' ' + unit} color="var(--d-resist)" />
        {grp('Gain unit', <Choice label="Gain unit" value={unit} onChange={switchUnit} options={[{ value: 'dBd', label: 'dBd' }, { value: 'dBi', label: 'dBi' }]} />)}
        <Readout label="Dial frequency" value={f1(dial)} unit=" kHz" color="var(--d-signal)" />
        <Readout label={'ERP (limit ' + limit + ' W)'} value={pw(erp)} color={over ? 'var(--d-bad)' : 'var(--d-power)'} />
      </Controls>
    </>
  )
}
