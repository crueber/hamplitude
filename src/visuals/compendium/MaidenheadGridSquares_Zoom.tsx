import { useState } from 'react'
import type { MouseEvent } from 'react'
import { C, Choice, Controls, Diagram, Ln, Readout, Slider, T, fmt } from '../kit'

const UP = 'ABCDEFGHIJKLMNOPQR', LO = 'abcdefghijklmnopqrstuvwx'
// About 69 miles per degree of latitude (USGS); a degree of longitude is that times cos(latitude).
const MI = 69
const MX = 70, MY = 70, MW = 480, MH = 240
// Zoom levels in the T8C lesson's colors: field signal, square power, subsquare resist.
const LV = [
  { n: 18, w: 20, h: 10, col: C.signal, lab: (i: number) => UP[i] },
  { n: 10, w: 2, h: 1, col: C.power, lab: (i: number) => String(i) },
  { n: 24, w: 1 / 12, h: 1 / 24, col: C.resist, lab: (i: number) => LO[i] },
]

/** Column and row of the 5′ × 2.5′ subsquare, counted from 180° W and 90° S, split into the three pairs. */
function locate(lon: number, lat: number) {
  const c = Math.min(4319, Math.floor((lon + 180) * 12)), r = Math.min(4319, Math.floor((lat + 90) * 24))
  const idx = [[Math.floor(c / 240), Math.floor(r / 240)], [Math.floor(c / 24) % 10, Math.floor(r / 24) % 10], [c % 24, r % 24]]
  const parts = idx.map(([i, j], k) => LV[k].lab(i) + LV[k].lab(j))
  return { idx, parts, west: [-180 + Math.floor(c / 240) * 20, -180 + Math.floor(c / 24) * 2], south: [-90 + Math.floor(r / 240) * 10, -90 + Math.floor(r / 24)] }
}
const deg = (v: number, p: string, m: string) => (v === 0 ? '0°' : `${fmt(Math.abs(v), 5)}° ${v < 0 ? m : p}`)
const r3 = (v: number) => Math.round(v * 1000) / 1000
const mi = (v: number) => (v < 0.1 ? 'under 0.1' : fmt(v, v < 10 ? 2 : 3))

/** A tappable 2:1 grid that zooms from the world's fields to one field's squares to one square's subsquares, with the 4- and 6-character locator for the chosen point. */
export function MaidenheadGridSquares_Zoom() {
  const [lon, setLon] = useState(-72.73)
  const [lat, setLat] = useState(41.71)
  const [zoom, setZoom] = useState(1)
  const { idx, parts, west, south } = locate(lon, lat)
  const lv = LV[zoom]
  const x0 = zoom === 0 ? -180 : west[zoom - 1], y0 = zoom === 0 ? -90 : south[zoom - 1]
  const spanX = lv.n * lv.w, spanY = lv.n * lv.h
  const px = (v: number) => MX + ((v - x0) / spanX) * MW, py = (v: number) => MY + MH - ((v - y0) / spanY) * MH
  const [ci, ri] = idx[zoom]
  const cw = MW / lv.n, ch = MH / lv.n
  // East-west size at each cell's own middle latitude.
  const cosAt = (v: number) => Math.cos((v * Math.PI) / 180)
  const sq = [2 * MI * cosAt(south[1] + 0.5), MI], sub = [(MI * cosAt(south[1] + (idx[2][1] + 0.5) / 24)) / 12, MI / 24]
  const sq4 = parts[0] + parts[1], sq6 = parts.join('')
  const names = ['World: 18 × 18 fields', `Field ${parts[0]}: 10 × 10 squares`, `Square ${sq4}: 24 × 24 subsquares`]
  const pick = (e: MouseEvent<SVGRectElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    const fx = Math.min(0.9999, Math.max(0, (e.clientX - b.left) / b.width)), fy = Math.min(0.9999, Math.max(0, (e.clientY - b.top) / b.height))
    setLon(r3(x0 + fx * spanX))
    setLat(r3(y0 + spanY - fy * spanY))
    setZoom(Math.min(2, zoom + 1))
  }
  const showRow = (i: number) => zoom < 2 || i === ri || (i % 2 === 0 && Math.abs(i - ri) !== 1)
  const grid = Array.from({ length: lv.n - 1 }, (_, i) => i + 1)
  const words = (v: number, p: string, m: string) => deg(v, p, m).replace('°', ' degrees')
  return (
    <>
      <Diagram w={640} h={358}
        title={`Grid locator for ${words(lat, 'north', 'south')}, ${words(lon, 'east', 'west')}: square ${sq4}, about ${mi(sq[0])} by ${fmt(sq[1], 2)} miles, and subsquare ${sq6}, about ${mi(sub[0])} by ${fmt(sub[1], 2)} miles. The map shows ${names[zoom]}; tap it to pick a point and zoom in.`}
        caption="A grid, not a map: no coastlines. Sizes are east to west by south to north, at about 69 miles per degree.">
        <text x={20} y={28} fontFamily="var(--font-mono)" fontSize={26} fontWeight={700} dominantBaseline="central">
          {parts.map((p, k) => <tspan key={k} fill={LV[k].col}>{p}</tspan>)}
        </text>
        <T x={MX} y={58} size={12} bold color={lv.col}>{names[zoom]}</T>
        <T x={MX + MW} y={58} size={12} mono color={C.muted} anchor="end">{`${deg(x0, 'E', 'W')} to ${deg(x0 + spanX, 'E', 'W')}`}</T>
        <T x={MX + MW + 8} y={MY + 8} size={12} mono color={C.muted}>{deg(y0 + spanY, 'N', 'S')}</T>
        <T x={MX + MW + 8} y={MY + MH - 8} size={12} mono color={C.muted}>{deg(y0, 'N', 'S')}</T>
        <rect x={MX} y={MY} width={MW} height={MH} fill={C.fill} stroke={lv.col} strokeWidth={2} />
        {grid.map((i) => <g key={i}>
          <Ln x1={MX + i * cw} y1={MY} x2={MX + i * cw} y2={MY + MH} color={C.fill2} width={1} />
          <Ln x1={MX} y1={MY + i * ch} x2={MX + MW} y2={MY + i * ch} color={C.fill2} width={1} />
        </g>)}
        <rect x={MX + ci * cw} y={MY + MH - (ri + 1) * ch} width={cw} height={ch} fill={lv.col} fillOpacity={0.35} stroke={lv.col} strokeWidth={2} />
        <circle cx={px(lon)} cy={py(lat)} r={5} fill={C.ink} stroke={C.bg} strokeWidth={2.5} />
        <rect x={MX} y={MY} width={MW} height={MH} fill="transparent" style={{ cursor: 'crosshair' }} onClick={pick} />
        {Array.from({ length: lv.n }, (_, i) => <g key={i}>
          <T x={MX + (i + 0.5) * cw} y={MY + MH + 13} size={12} mono anchor="middle" bold={i === ci} color={i === ci ? lv.col : C.muted}>{lv.lab(i)}</T>
          {showRow(i) && <T x={MX - 8} y={MY + MH - (i + 0.5) * ch} size={12} mono anchor="end" bold={i === ri} color={i === ri ? lv.col : C.muted}>{lv.lab(i)}</T>}
        </g>)}
        <T x={MX + MW / 2} y={MY + MH + 34} size={12.5} anchor="middle" color={C.muted}>first character of each pair: longitude, west → east; second: latitude, south → north</T>
      </Diagram>
      <Controls>
        <Slider label="Longitude" value={lon} min={-180} max={179.99} step={0.01} onChange={(v) => setLon(Math.round(v * 100) / 100)} format={(v) => deg(v, 'E', 'W')} color="var(--d-signal)" />
        <Slider label="Latitude" value={lat} min={-90} max={89.99} step={0.01} onChange={(v) => setLat(Math.round(v * 100) / 100)} format={(v) => deg(v, 'N', 'S')} color="var(--d-signal)" />
        <div>
          <span className="ctl-label" style={{ display: 'block', marginBottom: 6 }}>Zoom</span>
          <Choice label="Zoom" value={zoom} onChange={setZoom} options={[{ value: 0, label: 'World' }, { value: 1, label: 'Field' }, { value: 2, label: 'Square' }]} />
        </div>
        <Readout label={`4 characters: square ${sq4}`} value={`${mi(sq[0])} × ${fmt(sq[1], 2)}`} unit=" mi" color="var(--d-power)" />
        <Readout label={`6 characters: subsquare ${sq6}`} value={`${mi(sub[0])} × ${fmt(sub[1], 2)}`} unit=" mi" color="var(--d-resist)" />
      </Controls>
    </>
  )
}
