'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { approveAnswer, changeKind, closeReply, writeAsCustomer } from '@/app/actions'
import { dollars, firstName, footer } from '@/lib/business'
import { BLANK, KINDS, nextMessageDay, type Kind } from '@/lib/rules'
import type { Quote, Reply } from '@/lib/types'

const kindWords: Record<Kind, string> = { yes: 'Yes', question: 'Question', price: 'Price', later: 'Later', no: 'No', stop: 'Stop messages' }

type Props = { quote: Quote; left: number | null; failed: number[]; retry: (id: number) => void }

export function QuotePanel({ quote, left, failed, retry }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const opened = left === null
  // On a phone the wall sits below this panel, so a tapped chip has to bring you up here.
  useEffect(() => {
    if (opened && matchMedia('(max-width: 1023px)').matches) box.current?.scrollIntoView()
  }, [opened])
  const current = quote.replies.findLast((r) => !r.handled)
  const talk = [...quote.sent.map((s) => ({ ...s, mine: true })), ...quote.replies.map((r) => ({ ...r, mine: false }))].sort((a, b) => a.at - b.at)
  const nextOn = quote.status === 'open' && !quote.tooOld ? nextMessageDay(quote.sent.filter((s) => s.step).length) : null

  return (
    <div ref={box} className="scroll-mt-3 rounded-md bg-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-2xl font-bold">{quote.name}</h2>
        {left === null
          ? <Link href="/" scroll={false} className="grid min-h-11 place-items-center font-semibold underline underline-offset-4">Back to today</Link>
          : <p className="pt-1.5 text-soft">{left} to answer</p>}
      </div>
      <p>{dollars(quote.price)} for the {quote.job}</p>
      <ol className="mt-2 text-soft">
        {quote.lines.map((line, i) => <li key={line} className={current?.facts.includes(i + 1) ? 'font-semibold text-ink' : ''}>{line}</li>)}
      </ol>

      {talk.length > 0 && (
        <ul className="mt-5 grid gap-2.5">
          {talk.map((m) => (
            <li key={`${m.mine}${m.id}`} className={`max-w-[88%] rounded-lg px-3.5 py-2.5 whitespace-pre-line ${m.mine ? 'justify-self-end bg-ink text-white' : 'justify-self-start bg-wall'}`}>
              <span className="sr-only">{m.mine ? 'You' : quote.name}, day {m.day}: </span>{m.body.replace(footer, '').trim()}
            </li>
          ))}
        </ul>
      )}
      {nextOn && <p className="mt-3 text-soft">Next follow-up on day {nextOn}</p>}
      {quote.tooOld && <p className="mt-3 text-soft">Asked for a quote more than six months ago, so not messaged.</p>}

      {current
        ? current.kind
          ? <Answer key={current.id} reply={current} />
          : failed.includes(current.id)
            ? <Unsorted reply={current} retry={() => retry(current.id)} />
            : <p className="mt-5 min-h-12" role="status">Reading the reply</p>
        : <AsCustomer quote={quote} />}
    </div>
  )
}

function useAct() {
  const [busy, start] = useTransition()
  const [error, setError] = useState('')
  const act = (job: () => Promise<{ error?: string }>, done?: () => void) => start(async () => {
    const result = await job()
    setError(result.error ?? '')
    if (!result.error) done?.()
  })
  return { busy, act, error: error && <p role="alert" className="mt-3 font-semibold text-no">{error}</p> }
}

function KindPicker({ reply, act, busy }: { reply: Reply; act: ReturnType<typeof useAct>['act']; busy: boolean }) {
  return (
    <label className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="font-semibold">Sorted as</span>
      <select className="field min-h-11 w-auto" disabled={busy} value={reply.kind ?? ''} onChange={(e) => act(() => changeKind(reply.id, e.target.value as Kind))}>
        {!reply.kind && <option value="">Choose</option>}
        {KINDS.map((k) => <option key={k} value={k}>{kindWords[k]}</option>)}
      </select>
      {reply.why && <span className="text-soft">{reply.why}</span>}
    </label>
  )
}

function Answer({ reply }: { reply: Reply }) {
  const router = useRouter()
  const { busy, act, error } = useAct()
  const [text, setText] = useState(reply.draft ?? '')
  const toToday = () => router.replace('/', { scroll: false })
  return (
    <div className="mt-6">
      <KindPicker reply={reply} act={act} busy={busy} />
      <label className="mt-4 block">
        <span className="font-semibold">Your answer</span>
        <textarea className="field mt-1.5 block field-sizing-content min-h-28" maxLength={1000} value={text} onChange={(e) => setText(e.target.value)}
          onFocus={(e) => { // jump to the gap the AI left
            const at = e.target.value.indexOf(BLANK)
            if (at >= 0) e.target.setSelectionRange(at, at + BLANK.length)
          }} />
      </label>
      {reply.warning && <p className="mt-2 rounded-md bg-talking/30 px-3 py-2">{reply.warning}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" disabled={busy} className="btn btn-main" onClick={() => act(() => approveAnswer(reply.id, text), toToday)}>Approve answer</button>
        <button type="button" disabled={busy} className="btn btn-quiet" onClick={() => act(() => closeReply(reply.id), toToday)}>No answer needed</button>
      </div>
      {error}
    </div>
  )
}

function Unsorted({ reply, retry }: { reply: Reply; retry: () => void }) {
  const { busy, act, error } = useAct()
  return (
    <div className="mt-6 grid justify-items-start gap-3">
      <p>The AI did not answer. Sort this reply yourself, or try again.</p>
      <KindPicker reply={reply} act={act} busy={busy} />
      <button type="button" className="btn btn-quiet" onClick={retry}>Try again</button>
      {error}
    </div>
  )
}

function AsCustomer({ quote }: { quote: Quote }) {
  const { busy, act, error } = useAct()
  const [text, setText] = useState('')
  if (quote.sent.length === 0) return null
  return (
    <form className="mt-6" onSubmit={(e) => { e.preventDefault(); act(() => writeAsCustomer(quote.id, text), () => setText('')) }}>
      <label className="block">
        <span className="font-semibold">Reply as {firstName(quote.name)}</span>
        <input className="field mt-1.5 min-h-12" maxLength={300} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <p className="mt-1.5 text-soft">Claude reads this, so leave out anything private.</p>
      <button disabled={busy} className="btn btn-quiet mt-3">Send as {firstName(quote.name)}</button>
      {error}
    </form>
  )
}
