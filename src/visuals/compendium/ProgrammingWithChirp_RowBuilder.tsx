import { useState } from 'react'
import { C, Choice, Controls, Diagram, Readout, Slider, T } from '../kit'

// Typical US practice from the ARRL band plan (arrl.org/band-plan). Not live data; the repeater directory wins.
const TONE10 = [670, 693, 719, 744, 770, 797, 825, 854, 885, 915, 948, 974, 1000, 1035, 1072, 1109, 1148, 1188, 1230, 1273, 1318, 1365, 1413, 1462, 1514, 1567, 1598, 1622, 1655, 1679, 1713, 1738, 1773, 1799, 1835, 1862, 1899, 1928, 1966, 1995, 2035, 2065, 2107, 2181, 2257, 2291, 2336, 2418, 2503, 2541]
const mhz = (khz: number) => { const a = Math.abs(khz); return `${khz < 0 ? '−' : ''}${Math.floor(a / 1000)}.${String(a % 1000).padStart(3, '0')}` }
const hz = (i: number) => `${(TONE10[i] / 10).toFixed(1)} Hz`
const fit = (el: SVGSVGElement | null) => { if (el) el.style.minWidth = '0' }
type Dup = 'minus' | 'plus' | 'none'
type Mode = 'tone' | 'tsql' | 'none'
type Band = '2m' | '70cm'

function plan(band: Band, out: number): '−' | '+' | null {
  if (band !== '2m') return null
  if ((out >= 145200 && out <= 145500) || (out >= 146610 && out <= 146970)) return '−'
  if (out >= 147000 && out <= 147390) return '+'
  return null
}

/** A live CHIRP repeater row: output, duplex, offset and tone, with the transmit frequency and the usual mistakes. */
export function ProgrammingWithChirp_RowBuilder() {
  const [band, setBand] = useState<Band>('2m')
  const [out, setOut] = useState(146940)
  const [dup, setDup] = useState<Dup>('minus')
  const [mode, setMode] = useState<Mode>('tone')
  const [tone, setTone] = useState(12)
  const two = band === '2m'
  const off = two ? 600 : 5000
  const lo = two ? 144000 : 420000
  const hi = two ? 148000 : 450000
  const tx = dup === 'minus' ? out - off : dup === 'plus' ? out + off : out
  const sign = plan(band, out)
  const usual = sign === '−' ? out - off : sign === '+' ? out + off : tx
  const chosen = dup === 'minus' ? '−' : dup === 'plus' ? '+' : 'none'
  let dir = 'OK: Duplex matches typical US practice for this output.'
  let dirColor = 'var(--d-good)'
  if (sign && chosen !== 'none' && chosen !== sign) {
    dir = `Problem: the offset goes the wrong way. You would transmit on ${mhz(tx)} MHz; the usual input is ${mhz(usual)} MHz.`
    dirColor = 'var(--d-bad)'
  } else if (dup === 'none') {
    dir = "Problem: with no offset you would transmit on the repeater's own output, where it is not listening."
    dirColor = 'var(--d-bad)'
  } else if (!sign) {
    dir = two ? 'Check: this is not a band-plan repeater output, so set Duplex from the directory listing.' : 'Check: the ARRL plan leaves 70 cm direction to local option, so set Duplex from the directory listing.'
    dirColor = 'var(--d-resist)'
  }
  const toneLine = mode === 'tone'
    ? `OK: Tone sends ${hz(tone)} and leaves your receiver open.`
    : mode === 'tsql'
      ? `Check: TSQL sends ${hz(tone)} from the ToneSql column and mutes your speaker until that tone comes back. Repeater access usually needs only Tone.`
      : 'Problem: with no tone, a repeater that needs one will ignore you.'
  const toneColor = mode === 'tone' ? 'var(--d-good)' : mode === 'tsql' ? 'var(--d-resist)' : 'var(--d-bad)'
  const inside = tx >= lo && tx <= hi
  const bandLine = inside
    ? 'OK: Transmit frequency is inside the band.'
    : `Problem: you would transmit on ${mhz(tx)} MHz, outside the ${two ? '2 m' : '70 cm'} band (${two ? '144 to 148' : '420 to 450'} MHz).`
  const practice = sign ? `Typical US practice: ${sign} ${mhz(off)}` : two ? 'Not a band-plan repeater output: use the directory listing' : 'Local option: use the directory listing'
  const dupWord = dup === 'minus' ? 'minus' : dup === 'plus' ? 'plus' : 'none'
  const toneBit = mode === 'tone' ? `with a ${hz(tone).replace(' Hz', '')} hertz tone` : mode === 'tsql' ? `tone mode TSQL with ${hz(tone).replace(' Hz', '')} hertz in the ToneSql column, which also mutes your speaker until that tone comes back` : 'with no access tone'
  const dirBit = sign && chosen === sign ? 'duplex matches typical US practice' : sign && dup !== 'none' ? 'the duplex sign is the wrong way for typical US practice' : !sign ? 'no typical direction here, so the directory listing wins' : 'no offset, so you transmit on the output'
  const title = `A ${two ? '2 meter' : '70 centimeter'} repeater row: output ${mhz(out)} megahertz, duplex ${dupWord}, offset ${two ? '0.6' : '5'} megahertz, so you transmit on ${mhz(tx)} megahertz ${toneBit}; ${dirBit}.`
  const cells = [
    ['Frequency', mhz(out), C.signal],
    ['Duplex', dup === 'minus' ? '−' : dup === 'plus' ? '+' : '(None)', C.power],
    ['Offset', mhz(off), C.power],
    ['Tone Mode', mode === 'tone' ? 'Tone' : mode === 'tsql' ? 'TSQL' : '(None)', C.ink],
    [mode === 'tsql' ? 'ToneSql' : 'Tone', mode === 'none' ? '—' : hz(tone), mode === 'none' ? C.muted : C.current],
  ]
  const eq = dup === 'none' ? `${mhz(out)} (no offset) = ${mhz(tx)}` : `${mhz(out)} ${dup === 'minus' ? '−' : '+'} ${mhz(off)} = ${mhz(tx)}`
  return (
    <>
      <Diagram w={640} h={252} svgRef={fit} title={title} caption="Typical US practice from the ARRL band plan, as an example. Not live data; the repeater directory wins.">
        <T x={16} y={22} size={14} bold color={C.muted}>Your repeater row, in CHIRP's column order</T>
        {cells.map((c, i) => {
          const x = 16 + i * 124
          return (
            <g key={c[0]}>
              <rect x={x} y={40} width={116} height={78} rx={10} fill={C.fill} stroke={C.muted} strokeWidth={1.5} />
              <T x={x + 58} y={62} anchor="middle" size={14} color={C.muted}>{c[0]}</T>
              <T x={x + 58} y={92} anchor="middle" size={i === 1 ? 22 : 16} bold mono={i !== 1} color={c[2]}>{c[1]}</T>
            </g>
          )
        })}
        <T x={16} y={150} size={18} bold color={inside ? C.resist : C.bad}>{`You transmit on ${mhz(tx)} MHz`}</T>
        <T x={16} y={182} size={15} mono color={C.muted}>{eq}</T>
        <T x={16} y={216} size={14} color={C.muted}>{practice}</T>
      </Diagram>
      <div aria-live="polite" style={{ margin: '-4px 0 12px', padding: '10px 12px', border: '1px solid var(--line)', borderRadius: 'var(--r-sm)', background: 'var(--surface-2)', color: 'var(--ink)' }}>
        <output style={{ display: 'block', fontSize: 16, lineHeight: 1.45, color: dirColor }}>{dir}</output>
        <output style={{ display: 'block', fontSize: 16, lineHeight: 1.45, color: toneColor }}>{toneLine}</output>
        <output style={{ display: 'block', fontSize: 16, lineHeight: 1.45, color: inside ? 'var(--d-good)' : 'var(--d-bad)' }}>{bandLine}</output>
      </div>
      <Controls>
        <Slider label="Output frequency" value={out} min={lo} max={hi} step={two ? 15 : 25} onChange={setOut} format={(v) => `${mhz(v)} MHz`} color="var(--d-signal)" />
        <Slider label="Tone" value={tone} min={0} max={TONE10.length - 1} step={1} onChange={setTone} format={hz} color="var(--d-current)" />
        <Readout label="You transmit on" value={mhz(tx)} unit=" MHz" color={inside ? 'var(--d-resist)' : 'var(--d-bad)'} />
      </Controls>
      <div style={{ margin: '-6px 0 8px' }}>
        <span className="ctl-label" style={{ display: 'block', marginBottom: 6 }}>Band</span>
        <Choice label="Band" value={band} onChange={(b: Band) => { setBand(b); setOut(b === '2m' ? 146940 : 444000) }} options={[{ value: '2m', label: '2 m' }, { value: '70cm', label: '70 cm' }]} />
      </div>
      <div style={{ margin: '-6px 0 8px' }}>
        <span className="ctl-label" style={{ display: 'block', marginBottom: 6 }}>Duplex</span>
        <Choice label="Duplex" value={dup} onChange={setDup} options={[{ value: 'minus', label: '−' }, { value: 'plus', label: '+' }, { value: 'none', label: '(None)' }]} />
      </div>
      <div style={{ margin: '0 0 14px' }}>
        <span className="ctl-label" style={{ display: 'block', marginBottom: 6 }}>Tone mode</span>
        <Choice label="Tone mode" value={mode} onChange={setMode} options={[{ value: 'tone', label: 'Tone' }, { value: 'tsql', label: 'TSQL' }, { value: 'none', label: '(None)' }]} />
      </div>
    </>
  )
}
