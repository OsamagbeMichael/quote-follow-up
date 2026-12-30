import { ImageResponse } from 'next/og'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const alt = 'A wall of paint chips. Painted chips are quotes with an answer.'

const g = '#28794f', y = '#f0b429', b = '#6fa8d6', r = '#b34a33', k = '#343b3f', p = '#cdd2d4'
const wall = [g, g, y, y, g, r, b, k, y, y, g, y, r, g, g, g, r, p, p, p, p, p, p, p, p]

/** The picture shown when someone shares the link. */
export default function Image() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', background: '#eef0f1', color: '#1d2326', padding: 56, gap: 48 }}>
      <div style={{ display: 'flex', flexDirection: 'column', width: 480 }}>
        <div style={{ fontSize: 68, lineHeight: 1.05, letterSpacing: -2 }}>25 painting quotes, and no answers</div>
        <div style={{ fontSize: 30, marginTop: 28, color: '#566066' }}>Try the quote follow-up demo</div>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', width: 560, gap: 12 }}>
        {wall.map((colour, i) => (
          <div key={i} style={{ width: 100, height: 92, background: '#fff', display: 'flex', borderRadius: 3 }}>
            <div style={{ width: 100, height: 58, background: colour, borderRadius: 3 }} />
          </div>
        ))}
      </div>
    </div>,
    size,
  )
}
