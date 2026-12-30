'use server'

import { revalidatePath } from 'next/cache'
import { cookies, headers } from 'next/headers'
import { withFooter } from '@/lib/business'
import { db } from '@/lib/db'
import { COOKIE, currentDesk, dateOn, loadDesk, today } from '@/lib/desk'
import { addDays, DEMO_DAYS, hasBlank, KINDS, mayMessage, statusFor, type Kind } from '@/lib/rules'
import { seeds } from '@/lib/seed'

type Result = { error?: string }

// Kept in memory: fine for one server. With several, move it to Postgres.
const starts = new Map<string, number[]>()

/** Every visitor gets their own desk with their own 25 customers. */
export async function startDesk(): Promise<Result> {
  const who = (await headers()).get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
  const recent = (starts.get(who) ?? []).filter((t) => t > Date.now() - 3_600_000)
  if (recent.length >= 20) return { error: 'You have started this a lot. Try again in an hour.' }
  if (starts.size > 5000) starts.clear()
  starts.set(who, [...recent, Date.now()])

  const start = today()
  const id = await db().begin(async (sql) => {
    await sql`delete from desks where created_at < now() - interval '7 days'`
    await sql`delete from ai_answers where created_at < now() - interval '7 days'`
    const [desk] = await sql<{ id: string }[]>`insert into desks (started_on) values (${start}) returning id`
    for (const s of seeds) {
      await sql`insert into quotes (desk_id, slug, name, job, price, lines, requested_on)
        values (${desk.id}, ${s.slug}, ${s.name}, ${s.job}, ${s.price}, ${s.lines}, ${addDays(start, -s.asked)})`
    }
    return desk.id
  })
  ;(await cookies()).set(COOKIE, id, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 604_800 })
  revalidatePath('/')
  return {}
}

/** The owner approves today's follow-ups. The text comes from the server, never from the browser. */
export async function approveFollowUps(quoteIds: number[]): Promise<Result> {
  const desk = await currentDesk()
  if (!desk) return { error: 'Start the demo again.' }
  const wanted = new Set(quoteIds)
  const due = (await loadDesk(desk)).quotes.filter((q) => q.due && wanted.has(q.id))
  await db().begin(async (sql) => {
    for (const q of due) {
      // checked again here, in case a "stop" came in since the page loaded
      await sql`insert into sent (quote_id, day, step, body)
        select id, ${desk.day}, ${q.due!.step}, ${withFooter(q.due!.body)} from quotes where id = ${q.id} and status = 'open'
        on conflict do nothing`
    }
  })
  revalidatePath('/')
  return {}
}

/** The owner approves one answer, after any edits. */
export async function approveAnswer(replyId: number, text: string): Promise<Result> {
  const body = text.trim()
  if (!body) return { error: 'Write an answer first, or choose "No answer needed".' }
  if (body.length > 1000) return { error: 'Keep it under 1,000 characters.' }
  if (hasBlank(body)) return { error: 'Fill in the blank (___) first.' }
  const desk = await currentDesk()
  if (!desk) return { error: 'Start the demo again.' }
  const error = await db().begin(async (sql) => {
    const [row] = await sql<{ quoteId: number; status: string; requestedOn: string }[]>`
      select q.id "quoteId", q.status, q.requested_on::text "requestedOn" from replies r join quotes q on q.id = r.quote_id
      where r.id = ${replyId} and q.desk_id = ${desk.id} and r.kind is not null and not r.handled for update`
    if (!row) return 'This one is already done.'
    if (row.status === 'stopped') return 'This customer asked for no more messages.'
    if (!mayMessage(row.requestedOn, dateOn(desk))) return 'They asked more than six months ago, so we stop here.'
    await sql`insert into sent (quote_id, day, reply_id, body) values (${row.quoteId}, ${desk.day}, ${replyId}, ${withFooter(body)})`
    await sql`update replies set handled = true where quote_id = ${row.quoteId} and id <= ${replyId}`
  })
  revalidatePath('/')
  return error ? { error } : {}
}

export async function closeReply(replyId: number): Promise<Result> {
  const desk = await currentDesk()
  if (!desk) return { error: 'Start the demo again.' }
  await db()`update replies r set handled = true from quotes q where q.id = r.quote_id and q.desk_id = ${desk.id} and r.id = ${replyId} and r.kind is not null`
  revalidatePath('/')
  return {}
}

/** The owner knows best. A person can correct the AI, but not a customer's plain "stop". */
export async function changeKind(replyId: number, kind: Kind): Promise<Result> {
  if (!KINDS.includes(kind)) return { error: 'Pick one from the list.' }
  const desk = await currentDesk()
  if (!desk) return { error: 'Start the demo again.' }
  await db().begin(async (sql) => {
    const [row] = await sql<{ quoteId: number }[]>`
      update replies r set kind = ${kind}, sorted_by = 'owner', why = 'You sorted this one', handled = ${kind === 'stop'}
      from quotes q where q.id = r.quote_id and q.desk_id = ${desk.id} and r.id = ${replyId} and r.sorted_by is distinct from 'rule'
        and r.id = (select max(id) from replies where quote_id = q.id)
      returning q.id "quoteId"`
    if (row) await sql`update quotes set status = ${statusFor[kind]} where id = ${row.quoteId}`
  })
  revalidatePath('/')
  return {}
}

/** Jump to the next demo day. Only customers who got a message, or an answer to their question, write back. */
export async function nextDay(): Promise<Result> {
  const desk = await currentDesk()
  if (!desk) return { error: 'Start the demo again.' }
  const next = DEMO_DAYS.find((d) => d > desk.day)
  if (!next) return {}
  await db().begin(async (sql) => {
    const moved = await sql`update desks set day = ${next} where id = ${desk.id} and day = ${desk.day} returning id`
    if (!moved.length) return // a second click
    for (const s of seeds) {
      const body = s.replies?.find((r) => r.day === next)?.body
      if (body) await sql`insert into replies (quote_id, day, body) select q.id, ${next}, ${body} from quotes q
        where q.desk_id = ${desk.id} and q.slug = ${s.slug} and q.status in ('open', 'talking')
          and exists (select 1 from sent where quote_id = q.id and (q.status = 'open' or reply_id is not null))`
    }
  })
  revalidatePath('/')
  return {}
}

/** The visitor plays a customer. */
export async function writeAsCustomer(quoteId: number, text: string): Promise<Result> {
  const body = text.trim()
  if (!body) return { error: 'Type a reply first.' }
  if (body.length > 300) return { error: 'Keep it under 300 characters.' }
  const desk = await currentDesk()
  if (!desk) return { error: 'Start the demo again.' }
  const [{ count }] = await db()<{ count: number }[]>`select count(*)::int from replies r join quotes q on q.id = r.quote_id where q.desk_id = ${desk.id}`
  if (count >= 45) return { error: 'That is all the replies this demo takes. Start again for a fresh set.' }
  await db()`insert into replies (quote_id, day, body) select id, ${desk.day}, ${body} from quotes where id = ${quoteId} and desk_id = ${desk.id}`
  revalidatePath('/')
  return {}
}
