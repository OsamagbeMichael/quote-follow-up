import { Board } from '@/components/board'
import { RunningPaint } from '@/components/drips'
import { Poster } from '@/components/poster'
import { StartButton } from '@/components/start-button'
import { business } from '@/lib/business'
import { currentDesk, loadDesk } from '@/lib/desk'

export default async function Page({ searchParams }: { searchParams: Promise<{ quote?: string }> }) {
  const desk = await currentDesk()
  const { quote } = await searchParams
  return (
    <>
      {desk ? <Board desk={await loadDesk(desk)} selected={Number(quote) || null} /> : <Start />}
      <footer className="wrap pt-10 pb-8">{business.name} and its customers are invented. Nothing is really sent. A Bytes and Blueprints demo.</footer>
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
    <main>
      <Poster>
        <StartButton label="Chase 25 quotes" main />
        <div className="mt-4 md:mt-0">
          <p className="text-2xl leading-tight font-bold text-balance md:text-[max(1rem,2.05vw)]">25 people have a price from {business.owner}. Nobody has answered.</p>
          <p className="text-2xl leading-tight font-bold text-balance md:text-[max(1rem,2.05vw)]">An AI drafts the follow-ups. You approve them.</p>
          <p className="mt-1.5 font-bold md:text-[max(0.9rem,1.15vw)]">This is a demo business I created. The system is real. Try it.</p>
        </div>
      </Poster>
      <section className="pink relative bg-pink text-ink">
        <RunningPaint className="text-wall" />
        <div className="wrap pt-32 pb-16 sm:pt-48 sm:pb-24">
          <h2 className="title text-6xl sm:text-8xl">Who does what</h2>
          <dl className="mt-10 grid gap-8 text-lg md:grid-cols-3 md:gap-12">
            {parts.map(([who, what]) => <div key={who}><dt className="title text-4xl">{who}</dt><dd className="mt-2 font-medium text-pretty">{what}</dd></div>)}
          </dl>
        </div>
      </section>
    </main>
  )
}
