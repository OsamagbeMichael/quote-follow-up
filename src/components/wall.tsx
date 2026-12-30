import Link from 'next/link'
import { dollars, firstName } from '@/lib/business'
import type { Status } from '@/lib/rules'

export const look: Record<Status, { word: string; paint: string }> = {
  yes: { word: 'Yes', paint: 'bg-yes text-white' },
  talking: { word: 'Talking', paint: 'bg-talking text-ink' },
  later: { word: 'Later', paint: 'bg-later text-ink' },
  no: { word: 'No', paint: 'bg-no text-white' },
  stopped: { word: 'Stopped', paint: 'bg-stopped text-white' },
  open: { word: 'No answer', paint: 'bg-primer text-ink' },
}

export type Chip = { key: string | number; name: string; job: string; price: number; status: Status; href?: string; selected?: boolean; reading?: boolean }

export function Wall({ chips }: { chips: Chip[] }) {
  return (
    <ul className="grid grid-cols-5 gap-1.5 sm:gap-3">
      {chips.map((c) => {
        const { word, paint } = look[c.status]
        const body = (
          <>
            <span className="relative block h-12 bg-primer sm:h-[4.5rem]">
              {c.reading && <span className="absolute inset-0 grid place-items-end justify-start p-1.5 text-xs sm:p-2.5 sm:text-sm">Reading</span>}
              {c.status !== 'open' && <span key={c.status} className={`paint absolute inset-0 grid place-items-end justify-start p-1.5 text-xs font-semibold sm:p-2.5 sm:text-sm ${paint}`}>{word}</span>}
            </span>
            <span className="block p-1.5 sm:p-2.5">
              <span className="block truncate text-sm font-semibold sm:text-base">{firstName(c.name)}</span>
              <span className="hidden truncate text-sm text-soft sm:block">{c.job}</span>
              <span className="block text-xs tabular-nums sm:text-sm">{dollars(c.price)}</span>
            </span>
          </>
        )
        const frame = `block overflow-hidden rounded-sm bg-card ${c.selected ? 'ring-3 ring-ink' : ''}`
        return (
          <li key={c.key} className="min-w-0">
            {c.href
              ? <Link href={c.href} scroll={false} aria-current={c.selected || undefined} className={`${frame} shadow-sm hover:shadow-md`}>{body}</Link>
              : <div className={`${frame} shadow-sm`}>{body}</div>}
          </li>
        )
      })}
    </ul>
  )
}
