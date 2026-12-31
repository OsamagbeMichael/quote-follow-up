/** Wet paint running into the next section. Colour it with a text colour. */
export function RunningPaint({ className }: { className: string }) {
  const runs = [[0, 70, 40], [96, 54, 96], [178, 90, 30], [300, 44, 118], [372, 80, 54], [488, 58, 82], [570, 110, 26], [716, 48, 104], [790, 84, 44], [908, 56, 128], [990, 96, 34], [1122, 50, 90], [1200, 78, 50], [1312, 60, 112], [1392, 60, 40]]
  return (
    <svg aria-hidden viewBox="0 0 1440 140" preserveAspectRatio="xMidYMin slice" className={`pointer-events-none absolute inset-x-0 top-0 -mt-px h-16 w-full sm:h-28 ${className}`}>
      <rect width={1440} height={20} fill="currentColor" />{runs.map(([x, w, h]) => <rect key={x} x={x} y={-30} width={w} height={h + 30} rx={w / 2} fill="currentColor" />)}
    </svg>
  )
}
