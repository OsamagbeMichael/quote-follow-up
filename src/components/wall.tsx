import Link from 'next/link'
import { dollars, firstName } from '@/lib/business'
import type { Status } from '@/lib/rules'

export const look: Record<Status, { word: string; dye: string; text: string }> = {
  yes: { word: 'Yes', dye: 'var(--color-yes)', text: 'text-ink' },
  talking: { word: 'Talking', dye: 'var(--color-talking)', text: 'text-ink' },
  later: { word: 'Later', dye: 'var(--color-later)', text: 'text-ink' },
  no: { word: 'No', dye: 'var(--color-no)', text: 'text-ink' },
  stopped: { word: 'Stopped', dye: 'var(--color-stopped)', text: 'text-white' },
  open: { word: 'No answer', dye: '', text: 'text-white' },
}

export type Chip = { key: string | number; name: string; job: string; price: number; status: Status; href: string; selected?: boolean; reading?: boolean }

/** One taped-off patch for each quote. An answer paints it. */
export function Wall({ chips }: { chips: Chip[] }) {
  return (
    <ul className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-5 sm:gap-x-3 sm:gap-y-5">
      {chips.map((c) => {
        const { word, dye, text } = look[c.status], open = c.status === 'open'
        return (
          <li key={c.key} className={`patch min-w-0 ${open ? 'taped' : ''} ${c.selected ? 'outline-4 outline-offset-3 outline-white' : ''}`}>
            {!open && <span key={c.status} aria-hidden className="paint" style={{ '--dye': dye } as React.CSSProperties} />}
            <Link href={c.href} scroll={false} aria-current={c.selected || undefined} className={`relative flex min-h-26 flex-col p-2.5 leading-tight hover:underline sm:min-h-30 sm:p-3 ${text} ${open ? '-m-[2.5px]' : ''}`}>
              <span className="truncate text-base font-bold sm:text-lg">{firstName(c.name)}</span>
              <span className="truncate text-sm">{c.job}</span>
              <span className="text-sm tabular-nums">{dollars(c.price)}</span>
              <span className={`mt-auto pt-1 ${open ? 'text-sm' : 'font-display text-xl leading-none sm:text-2xl'}`}>{c.reading ? 'Reading' : word}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
