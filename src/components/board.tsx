'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { approveFollowUps, nextDay } from '@/app/actions'
import { business, dollars, footer } from '@/lib/business'
import { DEMO_DAYS } from '@/lib/rules'
import type { Desk, Quote } from '@/lib/types'
import { QuotePanel } from './quote-panel'
import { StartButton } from './start-button'
import { look, Wall } from './wall'

const AT_ONCE = 4
const waiting = (q: Quote) => q.replies.some((r) => !r.handled)

export function Board({ desk, selected }: { desk: Desk; selected: number | null }) {
  const { failed, retry } = useSorting(desk)
  useEffect(() => { if (desk.day === 1 && selected === null) scrollTo(0, 0) }, []) // eslint-disable-line react-hooks/exhaustive-deps -- only when the board first opens
  const { quotes } = desk
  const picked = quotes.find((q) => q.id === selected)
  // sorted replies first, so the owner never waits on the AI
  const queue = quotes.filter(waiting).sort((a, b) => Number(unsorted(a)) - Number(unsorted(b)))
  const shown = picked ?? queue[0]
  const answered = quotes.filter((q) => !['open', 'talking'].includes(q.status)).length
  const won = quotes.filter((q) => q.status === 'yes').reduce((sum, q) => sum + q.price, 0)

  return (
    <main className="wrap pt-5 lg:pt-6">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <p className="font-bold">{business.name}, day {desk.day}</p>
          <h1 className="title mt-2 text-5xl text-wet sm:text-7xl">{answered} of {quotes.length} quotes have an answer</h1>
          <p className="mt-2 text-xl">Quotes worth {dollars(won)} said yes</p>
        </div>
        <StartButton label="Start again" />
      </header>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-start">
        <section aria-label="Today" className="lg:order-2">
          {shown
            ? <QuotePanel key={shown.id} quote={shown} left={picked ? null : queue.length} failed={failed} retry={retry} />
            : <Today desk={desk} />}
        </section>
        <section aria-label="All quotes">
          <Wall chips={quotes.map((q) => ({
            key: q.id, name: q.name, job: q.job, price: q.price, status: q.status, reading: q.status === 'open' && unsorted(q),
            href: q.id === selected ? '/' : `/?quote=${q.id}`, selected: q.id === shown?.id,
          }))} />
          <p className="sr-only" aria-live="polite">{Object.entries(look).map(([s, l]) => `${l.word}: ${quotes.filter((q) => q.status === s).length}`).join(', ')}</p>
        </section>
      </div>
    </main>
  )
}

const unsorted = (q: Quote) => q.replies.some((r) => !r.kind)

/** Asks the server to sort new replies, four at a time. Each finished one refreshes the wall. */
function useSorting(desk: Desk) {
  const router = useRouter()
  const asked = useRef(new Set<number>())
  const running = useRef(0)
  const [failed, setFailed] = useState<number[]>([])
  const [turn, setTurn] = useState(0)

  useEffect(() => {
    const next = desk.quotes.flatMap((q) => q.replies).filter((r) => !r.kind && !asked.current.has(r.id))
    for (const { id } of next.slice(0, AT_ONCE - running.current)) {
      asked.current.add(id)
      running.current++
      fetch('/api/sort', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ replyId: id }) })
        .then((r) => r.ok, () => false)
        .then((ok) => {
          running.current--
          if (!ok) setFailed((f) => [...f, id])
          setTurn((t) => t + 1)
          router.refresh()
        })
    }
  }, [desk, turn, router])

  const retry = (id: number) => {
    asked.current.delete(id)
    setFailed((f) => f.filter((x) => x !== id))
    setTurn((t) => t + 1)
  }
  return { failed, retry }
}

/** Nothing to answer: today's follow-ups, or on to the next day. */
function Today({ desk }: { desk: Desk }) {
  const [busy, start] = useTransition()
  const [error, setError] = useState('')
  const [left, setLeft] = useState<number[]>([])
  const [all, setAll] = useState(false)
  const due = desk.quotes.filter((q) => q.due)
  const tooOld = desk.quotes.filter((q) => q.tooOld)
  const chosen = due.filter((q) => !left.includes(q.id))
  const next = DEMO_DAYS.find((d) => d > desk.day)
  const act = (job: () => Promise<{ error?: string }>) => start(async () => setError((await job()).error ?? ''))
  const nextButton = next && (
    <button type="button" disabled={busy} className={`btn ${due.length ? 'btn-quiet' : 'btn-main'}`} onClick={() => act(nextDay)}>Go to day {next}</button>
  )

  return (
    <div className="card rounded-2xl p-5 sm:p-7">
      <h2 className="title text-4xl">
        {due.length ? `${due.length} follow-up${due.length > 1 ? 's' : ''} to approve` : next ? `Day ${desk.day} is done` : 'The follow-ups are finished'}
      </h2>
      {due.length > 0 && (
        <>
          <ul className="mt-4 grid gap-4">
            {(all ? due : due.slice(0, 3)).map((q) => (
              <li key={q.id}>
                <label className="grid cursor-pointer grid-cols-[1.5rem_1fr] gap-3">
                  <input type="checkbox" className="mt-0.5 size-6 accent-ink" checked={!left.includes(q.id)}
                    onChange={(e) => setLeft(e.target.checked ? left.filter((id) => id !== q.id) : [...left, q.id])} />
                  <span><span className="font-semibold">{q.name}</span><br />{q.due!.body}</span>
                </label>
              </li>
            ))}
          </ul>
          {!all && due.length > 3 && <button type="button" className="mt-3 min-h-11 cursor-pointer font-semibold underline underline-offset-4" onClick={() => setAll(true)}>Show {due.length - 3} more</button>}
          <p className="mt-3 text-soft">Every message ends with: {footer}</p>
        </>
      )}
      {due.length === 0 && next && <p className="mt-2">Nobody is waiting for you. Pick a patch to read that conversation.</p>}
      {due.length === 0 && !next && <p className="mt-2">Nobody gets a fourth message. Pick a patch to read that conversation.</p>}
      {tooOld.length > 0 && <p className="mt-3 text-soft">Not messaged: {tooOld.map((q) => q.name).join(', ')}. They asked for a quote more than six months ago.</p>}
      <div className="mt-5 flex flex-wrap gap-3">
        {due.length > 0 && (
          <button type="button" disabled={busy || !chosen.length} className="btn btn-main" onClick={() => act(() => approveFollowUps(chosen.map((q) => q.id)))}>
            Approve {chosen.length} message{chosen.length === 1 ? '' : 's'}
          </button>
        )}
        {(!due.length || left.length > 0) && nextButton}
      </div>
      {error && <p role="alert" className="mt-3 font-bold text-error">{error}</p>}
    </div>
  )
}
