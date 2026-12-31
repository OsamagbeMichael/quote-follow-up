import type { ReactNode } from 'react'

const WET = '#ffe14a', NAVY = '#10164f'
const round = (n: number) => Number(n.toFixed(1))
/** Always the same "random" numbers, so the server and the browser draw the same roller. */
const noise = (n: number) => { const x = Math.sin(n * 91.7) * 43758.5453; return x - Math.floor(x) }

function Word({ x, y, size, wide, children, ...rest }: { x: number; y: number; size: number; wide: number; children: string } & React.SVGProps<SVGTextElement>) {
  return <text x={x} y={y} fontSize={size} textLength={wide} lengthAdjust="spacingAndGlyphs" {...rest}>{children}</text>
}
const taped = { fill: '#1b2bc4', stroke: '#7f8cff', strokeWidth: 4, strokeDasharray: '16 11' }

function Drips({ at }: { at: [x: number, y: number, long: number, thick: number][] }) {
  return <>{at.map(([x, y, h, w]) => (
    <g key={x} transform={`translate(${x} ${y})`}><g className="drip"><rect width={w} height={h} rx={w / 2} fill={WET} /><rect x={round(w * 0.24)} y={round(h * 0.45)} width={round(w * 0.2)} height={round(h * 0.36)} rx={3} fill="#fff8c9" /></g></g>
  ))}</>
}

/** Drawn with the sleeve's right edge near 0, so it sits on the edge of the wet paint. */
function Roller() {
  return (
    <>
      <path d="M22 4V-28H150V192H290V392" fill="none" stroke={NAVY} strokeWidth={20} strokeLinejoin="round" strokeLinecap="round" />
      <rect x={250} y={374} width={80} height={230} rx={34} fill="#ff5a36" /><rect x={264} y={402} width={14} height={150} rx={7} fill="#ff9b80" />
      <rect x={-38} width={120} height={350} rx={26} fill={WET} />
      {Array.from({ length: 110 }, (_, i) => <circle key={i} cx={round(-30 + noise(i) * 104)} cy={round(8 + noise(i + 200) * 334)} r={round(2 + noise(i + 400) * 4)} fill={i % 2 ? '#f0c81d' : '#fff2a0'} />)}
      <rect x={48} width={34} height={350} rx={17} fill="#e0b70f" opacity={0.6} />
    </>
  )
}

const dabs = ['Dana', 'Marc', 'Priya', 'Owen', 'Lucie', 'Greg', 'Helen', 'Tyler'], dye = ['#ff8fb8', WET, '#8fa0ff', '#ff6a45']

/** The first screen: the company name, still being painted. The roller finishes the word when you start. */
export function Poster({ children }: { children: ReactNode }) {
  const layer = 'absolute inset-0 size-full'
  return (
    <div className="poster">
      <h1 className="sr-only">Dry by Friday</h1>
      <div aria-hidden className="poster-art font-display">
        <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMin slice" className={`${layer} hidden md:block`}>
          <Word x={26} y={302} size={352} wide={930} fill="#ff8fb8">Dry by</Word>
          <Word x={26} y={626} size={400} wide={1390} {...taped}>Friday</Word>
          <g className="font-sans" fontSize={25} fontWeight={700} textAnchor="middle" fill={NAVY}>
            {dabs.map((t, i) => { const x = 1000 + (i % 4) * 106, y = 34 + Math.floor(i / 4) * 100; return <g key={t}><path d={`M${x} ${y + 8}q40-16 88 0q9 34-2 72q-46 12-84 0q-9-36-2-72z`} fill={dye[(i * 3 + (i > 3 ? 1 : 0)) % 4]} /><text x={x + 43} y={y + 54}>{t}</text></g> })}
          </g>
        </svg>
        <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMin slice" className={`${layer} wet hidden md:block`}>
          <Word x={26} y={626} size={400} wide={1390} fill={WET}>Friday</Word>
          <Drips at={[[88, 580, 104, 30], [306, 580, 88, 32], [540, 580, 68, 24], [604, 580, 100, 30], [748, 588, 60, 24], [838, 580, 96, 30]]} />
        </svg>
        <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMin slice" className={`${layer} hidden md:block`}><g className="roll"><g transform="translate(1040 306)"><Roller /></g></g></svg>

        <svg viewBox="0 0 390 520" className="block w-full md:hidden">
          <Word x={8} y={128} size={138} wide={374} fill="#ff8fb8">Dry by</Word>
          <Word x={8} y={304} size={214} wide={340} fill={WET}>Fri</Word>
          <Drips at={[[24, 286, 40, 15], [148, 286, 62, 16], [300, 286, 36, 13]]} />
          <Word x={8} y={478} size={190} wide={374} {...taped} strokeWidth={2.5} strokeDasharray="9 6">day</Word>
        </svg>
        <svg viewBox="0 0 390 520" className="wet absolute inset-x-0 top-0 w-full md:hidden"><Word x={8} y={478} size={190} wide={374} fill={WET}>day</Word></svg>
        <svg viewBox="0 0 390 520" className="absolute inset-x-0 top-0 w-full overflow-visible md:hidden"><g className="roll"><g transform="translate(266 330) scale(.46)"><Roller /></g></g></svg>
      </div>
      <div className="poster-words">{children}</div>
    </div>
  )
}
