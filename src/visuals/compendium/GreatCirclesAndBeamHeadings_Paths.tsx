import { useEffect, useState, type MouseEvent } from 'react'
import { C, Choice, Controls, Diagram, Ln, Readout, Slider, T, fmt } from '../kit'

// Spherical Earth, mean radius R = 3,958.8 mi (6,371 km); once around is 2πR, about 24,874 mi. Approximate.
const R = 3958.8, AROUND = 2 * Math.PI * 3958.8, RAD = Math.PI / 180
const HOMES = { av: { name: 'Apple Valley', lat: 44.73, lon: -93.22 }, w1aw: { name: 'W1AW', lat: 41.71, lon: -72.73 } }
const TARGETS = { tokyo: { name: 'Tokyo', lat: 35.68, lon: 139.69 }, moscow: { name: 'Moscow', lat: 55.76, lon: 37.62 }, sydney: { name: 'Sydney', lat: -33.87, lon: 151.21 } }
type V = [number, number, number]
const vec = (lat: number, lon: number): V => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)]
const ll = (v: V) => [Math.atan2(v[2], Math.hypot(v[0], v[1])) / RAD, Math.atan2(v[1], v[0]) / RAD]
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/** Haversine distance in miles and initial true bearing in degrees, spherical Earth. */
function greatCircle(lat1: number, lon1: number, lat2: number, lon2: number) {
  const p1 = lat1 * RAD, p2 = lat2 * RAD, dl = (lon2 - lon1) * RAD
  const h = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2
  const d = 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
  const b = Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)) / RAD
  return { d, b: (b + 360) % 360 }
}
const mi = (v: number) => (v < 1000 ? fmt(v, 3) : (Math.round(v / 10) * 10).toLocaleString('en-US'))
const hd = (v: number) => (Math.round(v * 10) % 3600 === 0 ? '0.0' : v.toFixed(1))
const ns = (v: number) => (v === 0 ? '0°' : fmt(Math.abs(v), 4) + '° ' + (v < 0 ? 'S' : 'N'))
const say = (s: string) => s.replace(/° N/g, ' degrees north').replace(/° S/g, ' degrees south').replace(/° E/g, ' degrees east').replace(/° W/g, ' degrees west').replace(/°/g, ' degrees').replace(/ mi\b/g, ' miles')
const ew = (v: number) => (v === 0 ? '0°' : fmt(Math.abs(v), 5) + '° ' + (v < 0 ? 'W' : 'E'))
// Phone layout (site breakpoint 640 px): the azimuthal view stacks under the flat map, and both span the full width.
function useNarrow() {
  const [narrow, setNarrow] = useState(false)
  useEffect(() => {
    const mq = matchMedia('(max-width: 640px)'), on = () => setNarrow(mq.matches)
    on(); mq.addEventListener('change', on); return () => mq.removeEventListener('change', on)
  }, [])
  return narrow
}

/** A great-circle path on a flat map and on an azimuthal-equidistant map centered on home, with short- and long-path headings and distances. */
export function GreatCirclesAndBeamHeadings_Paths() {
  const [home, setHome] = useState({ ...HOMES.av })
  const [tgt, setTgt] = useState({ ...TARGETS.tokyo })
  const narrow = useNarrow()
  const FX = 20, FY = narrow ? 44 : 50, FW = narrow ? 320 : 300, FH = narrow ? 160 : 150, AX = narrow ? 180 : 480, AY = narrow ? 536 : 186, AR = narrow ? 140 : 124
  const fx = (lon: number) => FX + ((lon + 180) / 360) * FW, fy = (lat: number) => FY + ((90 - lat) / 180) * FH
  const { d, b } = greatCircle(home.lat, home.lon, tgt.lat, tgt.lon)
  const same = d < 1, anti = d > Math.PI * R - 1, pole = Math.abs(home.lat) > 89.99
  const lb = (b + 180) % 360, wrap = b + 180 >= 360, long = AROUND - d
  const a = vec(home.lat, home.lon), tv = vec(tgt.lat, tgt.lon), ab = dot(a, tv)
  const tr = tv.map((x, i) => x - a[i] * ab), tn = Math.hypot(...tr), t = tr.map((x) => x / (tn || 1))
  const track = (s0: number, s1: number) => Array.from({ length: 121 }, (_, i) => {
    const s = s0 + ((s1 - s0) * i) / 120, [la, lo] = ll(a.map((x, k) => x * Math.cos(s) + t[k] * Math.sin(s)) as V)
    return [fx(lo), fy(la), lo] as const
  }).map(([x, y, lo], i, arr) => (i && Math.abs(lo - arr[i - 1][2]) < 180 ? 'L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1)).join('')
  const dl = d / R
  const az = (deg: number, r: number) => [AX + r * Math.sin(deg * RAD), AY - r * Math.cos(deg * RAD)]
  const [tx, ty] = az(b, (dl / Math.PI) * AR), [lx, ly] = az(lb, AR), [rx, ry] = az(b, AR)
  const ring = (m: number) => ((m / R) / Math.PI) * AR
  const verdict = same ? 'same point: there is no heading or path' : anti ? `antipode: every heading gets there, about ${mi(Math.PI * R)} mi` : pole ? 'home at a pole: a true heading has no meaning' : ''
  const pick = (e: MouseEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const lon = Math.round((-180 + ((e.clientX - r.left) / r.width) * 360) * 100) / 100, lat = Math.round((90 - ((e.clientY - r.top) / r.height) * 180) * 100) / 100
    setTgt({ name: 'target', lat: Math.max(-90, Math.min(90, lat)), lon: Math.max(-180, Math.min(180, lon)) })
  }
  const key = <K extends string>(o: Record<K, { lat: number; lon: number }>, p: { lat: number; lon: number }) => (Object.keys(o) as K[]).find((k) => o[k].lat === p.lat && o[k].lon === p.lon) ?? ''
  const antiOf = { lat: -home.lat, lon: home.lon > 0 ? home.lon - 180 : home.lon + 180 }
  const tKey = key(TARGETS, tgt) || (tgt.lat === antiOf.lat && tgt.lon === antiOf.lon ? 'anti' : '')
  const lbl = (x: number, y: number, s: string, col: string) => <T x={Math.min(Math.max(x + 8, FX + 4), FX + FW - 8 * s.length)} y={y < FY + 16 ? y + 13 : y - 11} size={12} bold color={col} stroke={C.fill} strokeWidth={3} paintOrder="stroke">{s}</T>
  return (
    <>
      <Diagram w={narrow ? 360 : 640} h={narrow ? 720 : 340} svgRef={(el) => { if (el) el.style.minWidth = narrow ? '0px' : '' }}
        title={say(verdict ? `From ${ns(home.lat)} ${ew(home.lon)} to ${ns(tgt.lat)} ${ew(tgt.lon)}: ${verdict}.` : `From ${ns(home.lat)} ${ew(home.lon)} to ${tgt.name} at ${ns(tgt.lat)} ${ew(tgt.lon)}: short path about ${hd(b)} degrees true and ${mi(d)} miles; long path about ${hd(lb)} degrees and ${mi(long)} miles. Approximate, spherical Earth.`)}
        caption={`Approximate, spherical Earth. ${narrow ? 'Below the flat map' : 'On the right'}, a straight line from home is a true heading; the rim is your antipode.`}>
        <T x={FX} y={24} size={13} bold color={C.muted}>Flat map: the path bends</T>
        <rect x={FX} y={FY} width={FW} height={FH} fill={C.fill} stroke={C.muted} strokeWidth={1} />
        {[-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map((v) => <Ln key={'x' + v} x1={fx(v)} y1={FY} x2={fx(v)} y2={FY + FH} color={C.fill2} width={1} />)}{[-60, -30, 0, 30, 60].map((v) => <Ln key={'y' + v} x1={FX} y1={fy(v)} x2={FX + FW} y2={fy(v)} color={C.fill2} width={v ? 1 : 2} />)}
        {!same && !anti && !pole && <path d={track(0, dl - 2 * Math.PI)} fill="none" stroke={C.power} strokeWidth={2.5} strokeDasharray="6 5" />}
        {!same && !anti && !pole && <path d={track(0, dl)} fill="none" stroke={C.signal} strokeWidth={3} strokeLinecap="round" />}
        <circle cx={fx(home.lon)} cy={fy(home.lat)} r={5} fill={C.ink} stroke={C.bg} strokeWidth={2} />
        <circle cx={fx(tgt.lon)} cy={fy(tgt.lat)} r={5} fill={C.signal} stroke={C.bg} strokeWidth={2} />
        {lbl(fx(home.lon), fy(home.lat), 'home', C.ink)}
        {!same && lbl(fx(tgt.lon), fy(tgt.lat), tgt.name, C.signal)}
        <rect x={FX} y={FY} width={FW} height={FH} fill="transparent" style={{ cursor: 'crosshair' }} onClick={pick} />
        <T x={FX} y={FY + FH + 13} size={12} mono color={C.muted}>180° W</T>
        <T x={FX + FW / 2} y={FY + FH + 13} size={12} mono color={C.muted} anchor="middle">0°</T>
        <T x={FX + FW} y={FY + FH + 13} size={12} mono color={C.muted} anchor="end">180° E</T>
        {verdict ? <T x={FX} y={narrow ? 258 : 250} size={13} bold color={C.resist}>{verdict.split(': ')[0]}:</T> : <T x={FX} y={narrow ? 258 : 250} size={12.5} color={C.muted}>haversine and initial bearing, R = 3,958.8 mi</T>}
        {verdict ? <T x={FX} y={274} size={12.5} color={C.muted}>{verdict.split(': ')[1]}</T> : <>
          <T x={FX} y={narrow ? 284 : 276} size={12.5} mono color={C.power}>{`long: ${hd(b)}° + 180°${wrap ? ' − 360°' : ''} = ${hd(lb)}°`}</T>
          <T x={FX} y={narrow ? 308 : 300} size={12.5} mono color={C.power}>{`≈ 24,874 − ${mi(d)} ≈ ${mi(long)} mi`}</T>
        </>}
        <Ln x1={FX} y1={narrow ? 334 : 326} x2={FX + 22} y2={narrow ? 334 : 326} color={C.signal} width={3} /><T x={FX + 28} y={narrow ? 334 : 326} size={12} color={C.muted}>short path</T>
        <Ln x1={FX + 96} y1={narrow ? 334 : 326} x2={FX + 118} y2={narrow ? 334 : 326} color={C.power} width={2.5} dash="6 5" /><T x={FX + 124} y={narrow ? 334 : 326} size={12} color={C.muted}>long path</T>
        <T x={FX + 186} y={narrow ? 334 : 326} size={12} color={C.muted}>tap map to move target</T>
        <T x={narrow ? 340 : 620} y={narrow ? 706 : 326} size={12} color={C.muted} anchor="end">rings 5,000 mi apart</T><T x={narrow ? 20 : 356} y={narrow ? 372 : 24} size={13} bold color={C.muted}>Centered on home: true lines</T>
        <circle cx={AX} cy={AY} r={AR} fill={C.fill} stroke={C.muted} strokeWidth={1.5} />
        {anti && !pole && <circle cx={AX} cy={AY} r={AR} fill="none" stroke={C.signal} strokeWidth={3} />}
        {[5000, 10000].map((m) => <circle key={m} cx={AX} cy={AY} r={ring(m)} fill="none" stroke={C.fill2} strokeWidth={1.5} strokeDasharray="4 4" />)}
        <Ln x1={AX} y1={AY - AR} x2={AX} y2={AY + AR} color={C.fill2} width={1} />
        <Ln x1={AX - AR} y1={AY} x2={AX + AR} y2={AY} color={C.fill2} width={1} />
        {[['N', AX, AY - AR - 12, 'middle'], ['E', AX + AR + 8, AY, 'start'], ['S', AX, AY + AR + 13, 'middle'], ['W', AX - AR - 8, AY, 'end']].map(([s, x, y, an]) => <T key={s} x={x as number} y={y as number} size={13} bold color={C.muted} anchor={an as 'middle'}>{s}</T>)}
        {!same && !anti && !pole && <><Ln x1={AX} y1={AY} x2={lx} y2={ly} color={C.power} width={2.5} dash="6 5" />
          <Ln x1={rx} y1={ry} x2={tx} y2={ty} color={C.power} width={2.5} dash="6 5" />
          <Ln x1={AX} y1={AY} x2={tx} y2={ty} color={C.signal} width={3} /></>}
        <circle cx={AX} cy={AY} r={5} fill={C.ink} stroke={C.bg} strokeWidth={2} />
        {!same && !anti && !pole && <circle cx={tx} cy={ty} r={5} fill={C.signal} stroke={C.bg} strokeWidth={2} />}
      </Diagram>
      <Controls>
        <div><span className="ctl-label" style={{ display: 'block', marginBottom: 6 }}>Home</span>
          <Choice label="Home" value={key(HOMES, home)} onChange={(k) => k && setHome({ ...HOMES[k as keyof typeof HOMES] })} options={[{ value: 'av', label: 'Apple Valley, MN' }, { value: 'w1aw', label: 'W1AW' }]} /></div>
        <Slider label="Home latitude" value={home.lat} min={-90} max={90} step={0.01} onChange={(v) => setHome({ ...home, lat: v })} format={ns} color="var(--d-muted)" />
        <Slider label="Home longitude" value={home.lon} min={-180} max={180} step={0.01} onChange={(v) => setHome({ ...home, lon: v })} format={ew} color="var(--d-muted)" />
        <div><span className="ctl-label" style={{ display: 'block', marginBottom: 6 }}>Target</span>
          <Choice label="Target" value={tKey} onChange={(k) => k === 'anti' ? setTgt({ name: 'antipode', ...antiOf }) : k && setTgt({ ...TARGETS[k as keyof typeof TARGETS] })} options={[{ value: 'tokyo', label: 'Tokyo' }, { value: 'moscow', label: 'Moscow' }, { value: 'sydney', label: 'Sydney' }, { value: 'anti', label: 'Antipode' }]} /></div>
        <Slider label="Target latitude" value={tgt.lat} min={-90} max={90} step={0.01} onChange={(v) => setTgt({ ...tgt, name: 'target', lat: v })} format={ns} color="var(--d-signal)" />
        <Slider label="Target longitude" value={tgt.lon} min={-180} max={180} step={0.01} onChange={(v) => setTgt({ ...tgt, name: 'target', lon: v })} format={ew} color="var(--d-signal)" />
        <Readout label={same ? 'Short path' : `Short path, about ${mi(d)} mi`} value={verdict ? '—' : hd(b) + '°'} color="var(--d-signal)" />
        <Readout label={same || anti ? 'Long path' : `Long path, about ${mi(long)} mi`} value={verdict ? '—' : hd(lb) + '°'} color="var(--d-power)" />
      </Controls>
    </>
  )
}
