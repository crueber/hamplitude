import { useState } from 'react'
import { C, Choice, Controls, Diagram, Ln, Slider, T } from '../kit'

// Offsets and short names come from Intl. Not a clock: nothing reads the current time.
const ZONES = [
  { id: 'America/New_York', label: 'Eastern (New York)', name: 'Eastern' }, { id: 'America/Chicago', label: 'Central (Chicago)', name: 'Central' },
  { id: 'America/Denver', label: 'Mountain (Denver)', name: 'Mountain' }, { id: 'America/Phoenix', label: 'Arizona (Phoenix)', name: 'Arizona' },
  { id: 'America/Los_Angeles', label: 'Pacific (Los Angeles)', name: 'Pacific' }, { id: 'Pacific/Honolulu', label: 'Hawaii (Honolulu)', name: 'Hawaii' },
]
const MINUS = '−'
const fit = (el: SVGSVGElement | null) => { if (el) el.style.minWidth = '0' }
const X0 = 92, X1 = 616, SPAN = X1 - X0
const xAt = (hour: number) => X0 + (hour / 24) * SPAN
const bits = (tz: string, ms: number, opt: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone: tz, ...opt }).formatToParts(new Date(ms))
const bit = (ps: Intl.DateTimeFormatPart[], t: Intl.DateTimeFormatPartTypes) => ps.find((p) => p.type === t)?.value ?? ''
const offMin = (tz: string, ms: number) => { const m = /GMT([+-])(\d\d):?(\d\d)?/.exec(bit(bits(tz, ms, { timeZoneName: 'longOffset' }), 'timeZoneName')); return m ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +(m[3] || 0)) : 0 }
const toUtc = (tz: string, y: number, mo: number, d: number, h: number, mi: number) => { const g = Date.UTC(y, mo - 1, d, h, mi); let u = g - offMin(tz, g) * 60000; u = g - offMin(tz, u) * 60000; return u }
const wall = (tz: string, ms: number) => { const ps = bits(tz, ms, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); return { y: +bit(ps, 'year'), mo: +bit(ps, 'month'), d: +bit(ps, 'day'), h: +bit(ps, 'hour'), mi: +bit(ps, 'minute') } }
const stamp = (ms: number, tz: string, weekday: 'short' | 'long', month: 'short' | 'long') => { const ps = bits(tz, ms, { weekday, month, day: 'numeric' }); return `${bit(ps, 'weekday')} ${bit(ps, 'month')} ${bit(ps, 'day')}` }
const offText = (mins: number) => { const a = Math.abs(mins), h = Math.floor(a / 60), m = a % 60; return `UTC${mins < 0 ? MINUS : '+'}${m ? `${h}:${String(m).padStart(2, '0')}` : h}` }
const behind = (mins: number) => { const h = Math.floor(Math.abs(mins) / 60), m = Math.abs(mins) % 60; return `${h} ${h === 1 ? 'hour' : 'hours'}${m ? ` and ${m} minutes` : ''}` }
const clock12 = (mins: number) => `${Math.floor(mins / 60) % 12 || 12}:${String(mins % 60).padStart(2, '0')} ${mins < 720 ? 'AM' : 'PM'}`
const hhmm = (mins: number) => `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`
// Width of bold Inter text, about 0.5 em per character (measured 7.3 to 7.9 px per character at 16 px).
const textW = (s: string, size: number) => s.length * size * 0.5
// Center x for a segment's date label inside [lo, hi], kept clear of the chosen-moment marker; null if it cannot fit.
const segLabel = (lo: number, hi: number, w: number, mx: number) => {
  const pad = 6, gap = 10
  if (hi - lo < w + 2 * pad) return null
  const c = (lo + hi) / 2
  if (Math.abs(c - mx) >= w / 2 + gap) return c
  const right = mx + gap + w / 2
  if (right + w / 2 <= hi - pad) return right
  const left = mx - gap - w / 2
  if (left - w / 2 >= lo + pad) return left
  return null
}
// Every UTC instant whose local wall time is y-mo-d h:mi in tz: none (spring gap), one, or two (fall-back repeat).
const utcCandidates = (tz: string, y: number, mo: number, d: number, h: number, mi: number) => {
  const g = Date.UTC(y, mo - 1, d, h, mi)
  const found = new Set<number>()
  for (const probe of [-36, -12, -3, 0, 3, 12, 36]) {
    const u = g - offMin(tz, g + probe * 3600000) * 60000
    const b = wall(tz, u)
    if (b.y === y && b.mo === mo && b.d === d && b.h === h && b.mi === mi) found.add(u)
  }
  return [...found].sort((a, b) => a - b)
}
const place = (x: number, chars: number, size: number, mx: number, lo = 14) => { const half = chars * size * 0.33; const c = Math.abs(mx - x) < half + 14 ? mx + (x < mx ? -(half + 16) : half + 16) : x; return Math.max(lo + half, Math.min(620 - half, c)) }

/** Local wall time to UTC for six US zones: the date rollover, and whether daylight time is in effect. */
export function UtcForHams_Converter() {
  const [tz, setTz] = useState('America/Chicago')
  const [date, setDate] = useState('2027-01-15')
  const [mins, setMins] = useState(1140)
  const parsed = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  const y = parsed ? +parsed[1] : 2027, mo = parsed ? +parsed[2] : 1, d = parsed ? +parsed[3] : 15
  const h = Math.floor(mins / 60), mi = mins % 60
  const u = toUtc(tz, y, mo, d, h, mi)
  const back = wall(tz, u)
  const gap = back.y !== y || back.mo !== mo || back.d !== d || back.h !== h || back.mi !== mi
  const zone = ZONES.find((z) => z.id === tz) ?? ZONES[1]
  const localMs = Date.UTC(y, mo - 1, d)
  const localDay = stamp(localMs, 'UTC', 'short', 'short')
  const ampm = clock12(mins)
  const om = gap ? 0 : offMin(tz, u)
  const std = Math.min(offMin(tz, toUtc(tz, y, 1, 1, 12, 0)), offMin(tz, toUtc(tz, y, 7, 1, 12, 0)))
  const dst = !gap && om > std
  const noDst = offMin(tz, toUtc(tz, y, 1, 1, 12, 0)) === offMin(tz, toUtc(tz, y, 7, 1, 12, 0))
  const kind = dst ? 'daylight' : 'standard'
  const short = gap ? '' : bit(bits(tz, u, { timeZoneName: 'short' }), 'timeZoneName')
  const utcDay = stamp(u, 'UTC', 'short', 'short')
  const uh = new Date(u).getUTCHours(), um = new Date(u).getUTCMinutes()
  const four = `${String(uh).padStart(2, '0')}:${String(um).padStart(2, '0')}`
  const zulu = `(${String(uh).padStart(2, '0')}${String(um).padStart(2, '0')}Z)`
  const localKey = y * 10000 + mo * 100 + d
  const utcKey = new Date(u).getUTCFullYear() * 10000 + (new Date(u).getUTCMonth() + 1) * 100 + new Date(u).getUTCDate()
  const dir = gap || utcKey === localKey ? '' : utcKey > localKey ? 'next' : 'previous'
  const offH = om / 60
  const midH = (24 - (((-offH % 24) + 24) % 24)) % 24
  const mx = xAt(mins / 60), xMid = xAt(gap ? 18 : midH), onRight = !gap && mins / 60 >= midH
  const cands = utcCandidates(tz, y, mo, d, h, mi)
  const ambiguous = !gap && cands.length > 1
  const ambNote = ambiguous ? ` Clocks fall back that night, so this local time happens twice; the ${dst ? 'first, daylight time' : 'second, standard time'} reading is shown.` : ''
  const sentence = gap ? `${ampm} ${zone.name} on ${localDay} does not exist. Clocks skip that hour, so it has no UTC time.` : `${ampm} ${short} on ${localDay} is ${four} UTC ${zulu} on ${utcDay}. Offset ${offText(om)}, ${noDst ? 'standard time all year: no daylight saving time here' : `${kind} time`}.${dir ? ` The UTC date is the ${dir} day.` : ''}${ambNote}`
  const title = gap ? `${ampm} ${zone.name} on ${stamp(localMs, 'UTC', 'long', 'long')} does not exist. Clocks skip that hour, so it has no UTC time.` : `${ampm} ${short} on ${stamp(localMs, 'UTC', 'long', 'long')} is ${four} UTC ${zulu} on ${stamp(u, 'UTC', 'long', 'long')}, ${behind(om)} ${om < 0 ? 'behind' : 'ahead of'} UTC, ${noDst ? 'standard time all year' : `${kind} time`}.`
  const localShown = gap ? `${ampm} ${zone.name}` : `${ampm} ${short}`
  const utcShown = `${four} UTC`
  const leftDay = stamp(u - mins * 60000, 'UTC', 'short', 'short')
  const rightDay = stamp(u - mins * 60000 + midH * 3600000, 'UTC', 'short', 'short')
  const note = `UTC date is the ${dir} day: ${utcDay}`
  // Date labels inside the UTC strip; a segment too narrow for its label gets it just under the strip instead.
  const hasMid = !gap && midH > 0
  const leftX = hasMid ? segLabel(X0, xMid, textW(leftDay, 16), mx) : null
  const rightX = hasMid ? segLabel(xMid, X1, textW(rightDay, 16), mx) : null
  const leftBelow = hasMid && leftX === null
  const rightBelow = hasMid && rightX === null
  const below = leftBelow || rightBelow
  const yUtc = below ? 208 : 186, yNote = below ? 238 : 220
  const clampX = (x: number, s: string, size: number) => Math.max(16 + textW(s, size) / 2, Math.min(624 - textW(s, size) / 2, x))
  return (
    <>
      <Diagram w={640} h={below ? 268 : 250} svgRef={fit} title={title} caption="Uses your browser's time zone data. Not a clock: pick any date and time.">
        <T x={20} y={20} size={17} bold color={C.signal}>{`${zone.name}, ${localDay}`}</T>
        <T x={620} y={20} anchor="end" size={17} bold color={gap ? C.ink : dst ? C.resist : C.ink}>{gap ? 'No UTC time' : noDst ? `${offText(om)}, no DST here` : `${offText(om)}, ${kind} time`}</T>
        <T x={place(mx, localShown.length, 17, -999)} y={50} anchor="middle" size={19} bold color={C.signal}>{localShown}</T>
        <rect x={X0} y={64} width={SPAN} height={32} rx={8} fill={C.signal} opacity={0.16} />
        <rect x={X0} y={64} width={SPAN} height={32} rx={8} fill="none" stroke={C.signal} strokeWidth={2} />
        <Ln x1={mx} y1={64} x2={mx} y2={96} color={C.ink} width={2.5} />
        <circle cx={mx} cy={80} r={6} fill={C.signal} stroke={C.bg} strokeWidth={2} />
        <T x={20} y={80} size={17} bold color={C.signal}>Local</T>
        <T x={20} y={144} size={17} bold color={C.power}>UTC</T>
        {[0, 6, 12, 18, 24].map((hr) => <T key={hr} x={xAt(hr)} y={112} anchor="middle" size={15} mono color={C.muted}>{String(hr).padStart(2, '0')}</T>)}
        {!gap && !near(mx) && <Ln x1={mx} y1={96} x2={mx} y2={128} color={C.ink} width={2.5} />}
        <defs><clipPath id="utc-strip"><rect x={X0} y={128} width={SPAN} height={32} rx={8} /></clipPath></defs>
        <g clipPath="url(#utc-strip)">
          <rect x={X0} y={128} width={SPAN} height={32} fill={gap ? C.fill : C.power} opacity={gap ? 1 : 0.12} />
          {!gap && dir && <rect x={onRight ? xMid : X0} y={128} width={onRight ? X1 - xMid : xMid - X0} height={32} fill={C.power} opacity={0.38} />}
        </g>
        <rect x={X0} y={128} width={SPAN} height={32} rx={8} fill="none" stroke={gap ? C.muted : C.power} strokeWidth={2} />
        {!gap && midH > 0 && Math.abs(mx - xMid) >= 1.5 && <Ln x1={xMid} y1={128} x2={xMid} y2={160} color={C.power} width={2} dash="3 3" />}
        {!gap && <Ln x1={mx} y1={128} x2={mx} y2={160} color={C.ink} width={2.5} />}
        {!gap && <circle cx={mx} cy={144} r={6} fill={C.power} stroke={C.bg} strokeWidth={2} />}
        {leftX !== null && <T x={leftX} y={144} anchor="middle" size={16} bold>{leftDay}</T>}
        {rightX !== null && <T x={rightX} y={144} anchor="middle" size={16} bold>{rightDay}</T>}
        {leftBelow && <T x={clampX((X0 + xMid) / 2, leftDay, 16)} y={176} anchor="middle" size={16} bold color={C.power}>{leftDay}</T>}
        {rightBelow && <T x={clampX((xMid + X1) / 2, rightDay, 16)} y={176} anchor="middle" size={16} bold color={C.power}>{rightDay}</T>}
        {gap && <T x={320} y={144} anchor="middle" size={16} bold>This local time does not exist</T>}
        {!gap && <T x={place(mx, utcShown.length, 18, -999)} y={yUtc} anchor="middle" size={21} bold color={C.power} mono>{utcShown}</T>}
        {!gap && dir && <T x={place(onRight ? (xMid + X1) / 2 : (X0 + xMid) / 2, note.length, 15, -999)} y={yNote} anchor="middle" size={17} bold color={C.power}>{note}</T>}
      </Diagram>
      <div aria-live="polite" style={{ margin: '-4px 0 12px', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: 'var(--r-sm)', background: 'var(--surface-2)', color: 'var(--ink)' }}>
        <output style={{ display: 'block', fontSize: 16, lineHeight: 1.45 }}>{sentence}</output>
      </div>
      <div style={{ margin: '0 0 8px' }}>
        <span className="ctl-label" style={{ display: 'block', marginBottom: 6 }}>Time zone</span>
        <Choice label="Time zone" value={tz} onChange={setTz} options={ZONES.map((z) => ({ value: z.id, label: z.label }))} />
      </div>
      <Controls>
        <label className="ctl-slider">
          <span className="ctl-top"><span className="ctl-label">Date</span></span>
          <input type="date" value={date} aria-label="Local date" onChange={(e) => { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) setDate(e.target.value) }} style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--line-strong)', background: 'var(--surface)', color: 'var(--ink)', font: 'inherit' }} />
        </label>
        <Slider label="Local time" value={mins} min={0} max={1425} step={15} onChange={(v) => setMins(Math.round(v / 15) * 15)} format={(v) => `${clock12(v)} (${hhmm(v)})`} color="var(--d-signal)" />
      </Controls>
    </>
  )
}

function near(mx: number) { return [0, 6, 12, 18, 24].some((hr) => Math.abs(xAt(hr) - mx) < 18) }
