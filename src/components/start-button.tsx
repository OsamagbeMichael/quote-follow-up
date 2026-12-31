'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { startDesk } from '@/app/actions'

export function StartButton({ label, main }: { label: string; main?: boolean }) {
  const router = useRouter()
  const [busy, start] = useTransition()
  const [error, setError] = useState('')
  return (
    <>
      <button type="button" disabled={busy} className={`btn ${main ? 'btn-main min-h-14 w-full px-7 text-xl md:w-auto md:shrink-0 md:text-[max(1.05rem,1.6vw)]' : 'btn-quiet'}`} onClick={() => start(async () => {
        const result = await startDesk()
        setError(result.error ?? '')
        if (!result.error) router.replace('/', { scroll: false })
      })}>{label}</button>
      {error && <p role="alert" className="mt-2 font-bold">{error}</p>}
    </>
  )
}
