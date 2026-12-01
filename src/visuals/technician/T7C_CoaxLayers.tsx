import { Box, C, Diagram, Ln, T } from '../kit'

const pt = (cx: number, cy: number, r: number, deg: number): [number, number] => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)]

/** Coax cross-section and how moisture fails a cable. */
export function CoaxLayers() {
  const cx = 168, cy = 108
  const labels: { deg: number; r: number; y: number; head: string; sub: string }[] = [
    { deg: -50, r: 80, y: 28, head: 'Outer jacket', sub: 'UV-resistant, keeps water out' },
    { deg: -18, r: 68, y: 76, head: 'Braid shield', sub: 'woven copper' },
    { deg: 22, r: 42, y: 124, head: 'Dielectric', sub: 'insulator between the two' },
    { deg: 55, r: 8, y: 172, head: 'Centre conductor', sub: 'carries the signal' },
  ]
  return (
    <Diagram w={640} h={290} title="Coax cross-section: centre conductor, dielectric, braid shield and outer jacket. Below, how UV damage or a leaky connector lets water into the cable and fails it."
      caption="UV cracks the jacket and lets water in. Moisture is what kills the cable.">
      <circle cx={cx} cy={cy} r={86} fill={C.ink} fillOpacity={0.55} stroke={C.ink} strokeWidth={2} />
      <circle cx={cx} cy={cy} r={72} fill={C.fill2} stroke={C.muted} strokeWidth={5} strokeDasharray="2 3" />
      <circle cx={cx} cy={cy} r={64} fill={C.fill} stroke={C.ink} strokeWidth={1.5} />
      <circle cx={cx} cy={cy} r={12} fill={C.resist} stroke={C.ink} strokeWidth={2} />
      {labels.map((l) => {
        const [x, y] = pt(cx, cy, l.r, l.deg)
        return (
          <g key={l.head}>
            <Ln x1={x} y1={y} x2={330} y2={l.y} color={C.ink} width={1.5} />
            <circle cx={x} cy={y} r={3} fill={C.ink} stroke={C.bg} strokeWidth={1} />
            <T x={336} y={l.y - 7} bold size={13}>{l.head}</T>
            <T x={336} y={l.y + 10} size={12} color={C.muted}>{l.sub}</T>
          </g>
        )
      })}
      <T x={6} y={214} bold size={13} color={C.bad}>How coax fails</T>
      {[['UV light', 'cracks the jacket'], ['Water gets in', 'cracks, connectors'], ['Moisture', 'ruins the cable'], ['Cable fails', 'loss soars']].map(([a, b], i) => (
        <g key={a}>
          <Box x={6 + i * 160} y={226} w={140} h={52} label={a} sub={b} size={14} color={i === 3 ? C.bad : C.muted} />
          {i < 3 && <Ln x1={148 + i * 160} y1={252} x2={164 + i * 160} y2={252} color={C.muted} width={2.5} arrow />}
        </g>
      ))}
    </Diagram>
  )
}
