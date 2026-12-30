import { z } from 'zod'
import { AiError, sortReply } from '@/lib/ai'
import { askOnce } from '@/lib/ask'
import { db } from '@/lib/db'
import { currentDesk, loadDesk } from '@/lib/desk'
import { statusFor } from '@/lib/rules'

export const maxDuration = 90

/** Sorts one reply. A route, not an action, so the screen can ask for four at once. */
export async function POST(request: Request) {
  const input = z.object({ replyId: z.number().int().positive() }).safeParse(await request.json().catch(() => null))
  const desk = await currentDesk()
  if (!input.success || !desk) return Response.json({ error: 'Not found' }, { status: 404 })
  const { replyId } = input.data
  const quote = (await loadDesk(desk)).quotes.find((q) => q.replies.some((r) => r.id === replyId))
  const reply = quote?.replies.find((r) => r.id === replyId)
  if (!quote || !reply) return Response.json({ error: 'Not found' }, { status: 404 })
  if (reply.kind) return Response.json({ ok: true })

  // only what came before this reply, without the legal footer
  const history = [
    ...quote.sent.map((s) => ({ at: s.at, from: 'owner' as const, body: s.body.split('\n\n').slice(0, -1).join('\n\n') })),
    ...quote.replies.filter((r) => r.id < replyId).map((r) => ({ at: r.at, from: 'customer' as const, body: r.body })),
  ].sort((a, b) => a.at - b.at).map(({ from, body }) => ({ from, body }))

  try {
    const s = await sortReply({ job: quote.job, price: quote.price, lines: quote.lines, history, reply: reply.body }, askOnce)
    await db().begin(async (sql) => {
      const saved = await sql`update replies set kind = ${s.kind}, sorted_by = ${s.sortedBy}, why = ${s.why}, draft = ${s.draft}, facts = ${s.facts},
        warning = ${s.warning}, handled = ${s.kind === 'stop'} where id = ${replyId} and kind is null returning id`
      // once stopped, always stopped: a later reply can't reopen it by itself
      if (saved.length) await sql`update quotes set status = ${statusFor[s.kind]} where id = ${quote.id} and status <> 'stopped'`
    })
    return Response.json({ ok: true })
  } catch (error) {
    console.error('reply not sorted', replyId, error instanceof AiError ? error.message : error)
    return Response.json({ error: "The AI didn't answer. Sort this one yourself, or try again." }, { status: 502 })
  }
}
