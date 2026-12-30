import { Board } from '@/components/board'
import { StartButton } from '@/components/start-button'
import { Wall } from '@/components/wall'
import { business } from '@/lib/business'
import { currentDesk, loadDesk } from '@/lib/desk'
import { seeds } from '@/lib/seed'

export default async function Page({ searchParams }: { searchParams: Promise<{ quote?: string }> }) {
  const desk = await currentDesk()
  const { quote } = await searchParams
  return (
    <>
      {desk ? <Board desk={await loadDesk(desk)} selected={Number(quote) || null} /> : <Start />}
      <footer className="wrap pt-10 pb-8 text-soft">
        {desk && `${business.name} and its customers are invented. Nothing is really sent. `}
        A Bytes and Blueprints demo.
      </footer>
    </>
  )
}

const parts = [
  ['The AI', 'Reads each reply, sorts it, and drafts an answer from the quote. If the quote has no answer, it leaves a gap.'],
  ['Fixed rules', 'Set the days, stop after three messages, and end everything when a customer says stop.'],
  ['The owner', 'Approves every message, and decides prices, dates and discounts.'],
]

function Start() {
  return (
    <main className="wrap">
      <div className="grid gap-8 pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:items-center lg:gap-14 lg:pt-14">
      <div>
        <h1 className="text-5xl leading-[1.02] font-bold tracking-tight text-balance xl:text-6xl">25 painting quotes, and no answers</h1>
        <p className="mt-5 text-lg text-pretty">
          You are {business.owner}, the owner. Approve the follow-ups, watch the replies get sorted, and check each answer before it goes.
        </p>
        <p className="mt-3 text-lg text-pretty text-soft">The company and its customers are invented. Nothing is really sent.</p>
        <div className="mt-7"><StartButton label="Follow up on 25 quotes" main /></div>
      </div>
        <Wall chips={seeds.map((s) => ({ key: s.slug, name: s.name, job: s.job, price: s.price, status: 'open' }))} />
      </div>
      <section className="mt-14 lg:mt-20">
        <h2 className="text-3xl font-bold tracking-tight">Who does what</h2>
        <dl className="mt-5 grid gap-6 text-lg md:grid-cols-3 md:gap-10">
          {parts.map(([who, what]) => <div key={who}><dt className="font-bold">{who}</dt><dd className="mt-1 text-pretty">{what}</dd></div>)}
        </dl>
      </section>
    </main>
  )
}
