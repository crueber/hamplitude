import { useState } from 'react'
import { C, Choice, Controls, Diagram, Ln, Slider, T, fmt } from '../kit'

const FREQS = [
  { f: 0.146, label: '146 MHz' },
  { f: 0.446, label: '446 MHz' },
  { f: 0.915, label: '915 MHz' },
  { f: 2.4, label: '2.4 GHz' },
  { f: 5.8, label: '5.8 GHz' },
]
const C0 = 299792458 // speed of light, m/s
const XL = 60, XR = 580, RAY = 118, MAXBASE = 228, TOP = 34 // drawing: antennas at XL/XR, direct ray at RAY, ground no lower than MAXBASE, nothing above TOP
const FT = 3.28084
const minus = (s: string) => s.replace('-', '−')

/** Path profile with the first Fresnel zone and its 60% clearance envelope around the direct ray, plus one obstacle whose position and height set the clearance and the status. */
export function FresnelZones_Clearance() {
  const [f, setF] = useState(2.4)
  const [D, setD] = useState(5)
  const [pos, setPos] = useState(50)
  const [oh, setOh] = useState(30)
  const r1mid = 0.5 * Math.sqrt((C0 / (f * 1e9)) * D * 1000) // midpoint first-zone radius, m
  const d1 = (D * pos) / 100, d2 = D - d1
  const rObs = Math.sqrt(((C0 / (f * 1e9)) * d1 * 1000 * d2 * 1000) / (D * 1000)) // first-zone radius at the obstacle, m
  const clear = 60 - oh // clearance between the obstacle top and the ray, m (antennas 60 m above flat ground)
  const frac = clear / rObs // clearance as a share of the first-zone radius there
  const state = frac >= 0.6 ? 'clear' : frac > 0 ? 'encroached' : 'grazing'
  const col = state === 'clear' ? C.good : state === 'encroached' ? C.resist : C.bad
  const status = state === 'clear' ? 'Clear (≥60%)' : state === 'encroached' ? 'Encroached (<60%)' : clear === 0 ? 'Grazing (~6 dB loss)' : 'Blocked (~6+ dB loss)'
  // px per meter, one vertical scale for the zone, the obstacle and the 60 m antennas: the ground stays at or above MAXBASE, and the zone top and a tall obstacle stay below TOP
  const k = Math.min((MAXBASE - RAY) / 60, (RAY - TOP) / Math.max(r1mid, oh - 60))
  const BASE = RAY + 60 * k // ground: exactly 60 m below the ray on the same scale
  const sx = (km: number) => XL + ((XR - XL) * km) / D
  const ell = (s: number) => Array.from({ length: 81 }, (_, i) => { const u = i / 80; return `${i ? 'L' : 'M'}${(XL + (XR - XL) * u).toFixed(1)},${(RAY - s * k * r1mid * 2 * Math.sqrt(u * (1 - u))).toFixed(1)}` })
  const zone = [...ell(1), ...ell(-1).reverse().map((p) => p.replace('M', 'L'))].join(' ') + ' Z'
  const inner = [...ell(0.6), ...ell(-0.6).reverse().map((p) => p.replace('M', 'L'))].join(' ') + ' Z'
  const ox = sx(d1), oy = RAY + clear * k, below = RAY + r1mid * k
  const m = (v: number) => `${minus(fmt(v, 3))} m`
  const mf = (v: number) => `${minus(fmt(v, 3))} m (${minus(String(Math.round(v * FT)))} ft)`
  const fl = FREQS.find((q) => q.f === f)!.label
  const pct = Math.round(frac * 100)
  const u = (ox - XL) / (XR - XL), zEdge = RAY + k * r1mid * 2 * Math.sqrt(u * (1 - u)) // bottom edge of the zone at the obstacle
  const labLeft = ox > 440
  let labSide = oh === 0 || (oy > zEdge + 4 && oy > RAY + 14)
  let labX = labSide ? (labLeft ? ox - 19 : ox + 19) : ox, labY = oh === 0 ? BASE - 8 : labSide ? (oy + BASE) / 2 : Math.min(oy, 2 * RAY - zEdge) - 16 // a flat obstacle: label beside the dot, just above the ground line
  if (!labSide && labY < 34) { labSide = true; labX = labLeft ? ox - 19 : ox + 19; labY = Math.max(oy + 26, 42) } // a tall obstacle near the top: put the label beside it instead of off the top
  return (
    <>
      <Diagram w={640} h={348}
        title={`First Fresnel zone on a ${fmt(D)} kilometer path at ${fl}: the midpoint radius is ${m(r1mid)}. An obstacle ${fmt(d1, 3)} kilometers along, ${oh} meters tall, leaves ${m(clear)} of clearance, ${pct} percent of the zone there. Status: ${status}.`}
        caption="Illustrative path profile, not a terrain profiler: flat ground, antennas 60 m up, vertical scale exaggerated.">
        <T x={20} y={18} size={13} bold color={C.muted}>{`${fl} · ${fmt(D)} km path · vertical scale exaggerated`}</T>
        <path d={zone} fill={C.signal} fillOpacity={0.12} stroke={C.signal} strokeWidth={2} />
        <path d={inner} fill={C.good} fillOpacity={0.14} stroke={C.good} strokeWidth={1.5} strokeDasharray="5 4" />
        <Ln x1={XL} y1={BASE} x2={XR} y2={BASE} color={C.muted} width={2} />
        <Ln x1={XL} y1={RAY} x2={XR} y2={RAY} color={C.ink} width={2} dash="6 4" />
        <Ln x1={XL} y1={BASE} x2={XL} y2={RAY} color={C.ink} width={5} />
        <Ln x1={XR} y1={BASE} x2={XR} y2={RAY} color={C.ink} width={5} />
        <T x={XL} y={BASE + 15} anchor="middle" size={12} color={C.muted}>0 km</T>
        <T x={XR} y={BASE + 15} anchor="middle" size={12} color={C.muted}>{`${fmt(D)} km`}</T>
        <Ln x1={320} y1={RAY} x2={320} y2={below} color={C.signal} width={1.5} dash="3 3" />
        <Ln x1={320} y1={RAY} x2={320} y2={RAY + 0.6 * r1mid * k} color={C.good} width={3} />
        {oh > 0 && <rect x={ox - 13} y={Math.min(oy, BASE - 2)} width={26} height={Math.max(BASE - oy, 2)} rx={3} fill={C.resist} fillOpacity={0.55} stroke={C.resist} strokeWidth={2} />}
        <circle cx={ox} cy={oy} r={5} fill={col} stroke={C.bg} strokeWidth={2} />
        <T x={labX} y={labY} anchor={labSide ? (labLeft ? 'end' : 'start') : 'middle'} size={12.5} bold color={C.resist} stroke={C.bg} strokeWidth={4} paintOrder="stroke">obstacle</T>
        <rect x={20} y={252} width={600} height={86} rx={10} fill={C.fill} stroke={C.muted} strokeWidth={1.5} />
        <T x={36} y={271} size={13} bold color={C.signal}>First Fresnel zone at midpoint</T>
        <T x={36} y={290} size={13} mono>{mf(r1mid)}</T>
        <T x={36} y={311} size={13} bold color={C.good}>60% needed at obstacle</T>
        <T x={36} y={329} size={13} mono>{mf(0.6 * rObs)}</T>
        <T x={330} y={271} size={13} bold color={C.resist}>Clearance at the obstacle</T>
        <T x={330} y={290} size={13} mono>{pct > 999 ? `${mf(clear)}, far below the zone` : `${mf(clear)}, ${minus(String(pct))}% of the zone`}</T>
        <T x={330} y={311} size={13} bold color={C.muted}>Status</T>
        <T x={330} y={329} size={14} bold color={col}>{status}</T>
      </Diagram>
      <Controls>
        <Slider label="Path distance" value={D} min={1} max={20} step={0.5} onChange={setD} format={(v) => `${fmt(v)} km`} color="var(--d-signal)" />
        <Slider label="Obstacle position" value={pos} min={10} max={90} step={5} onChange={setPos} format={(v) => `${v}%`} color="var(--d-resist)" />
        <Slider label="Obstacle height" value={oh} min={0} max={90} step={1} onChange={setOh} format={(v) => `${v} m (${Math.round(v * FT)} ft)`} color="var(--d-resist)" />
      </Controls>
      <div style={{ margin: '-6px 0 14px' }}>
        <Choice label="Frequency" value={f} onChange={setF} options={FREQS.map((q) => ({ value: q.f, label: q.label }))} />
      </div>
    </>
  )
}
