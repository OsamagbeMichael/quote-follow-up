import 'server-only'
import { cookies } from 'next/headers'
import { followUp } from './business'
import { db } from './db'
import { addDays, dueStep, mayMessage } from './rules'
import type { Desk, Quote } from './types'

export const COOKIE = 'desk'
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date())

type DeskRow = { id: string; day: number; startedOn: string }

export async function currentDesk(): Promise<DeskRow | null> {
  const id = (await cookies()).get(COOKIE)?.value
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) return null
  const [desk] = await db()<DeskRow[]>`select id, day, started_on::text "startedOn" from desks where id = ${id}`
  return desk ?? null
}

/** The date it is on this desk: the start date plus the demo days gone by. */
export const dateOn = (desk: DeskRow) => addDays(desk.startedOn, desk.day - 1)

export async function loadDesk(desk: DeskRow): Promise<Desk> {
  const rows = await db()<Omit<Quote, 'due' | 'tooOld'>[]>`
    select q.id, q.name, q.job, q.price, q.lines, q.requested_on::text "requestedOn", q.status,
      coalesce((select json_agg(json_build_object('id', r.id, 'day', r.day, 'body', r.body, 'kind', r.kind, 'sortedBy', r.sorted_by,
        'why', r.why, 'facts', r.facts, 'draft', r.draft, 'warning', r.warning, 'handled', r.handled, 'at', extract(epoch from r.created_at)) order by r.id) from replies r where r.quote_id = q.id), '[]') replies,
      coalesce((select json_agg(json_build_object('id', s.id, 'day', s.day, 'step', s.step, 'body', s.body, 'at', extract(epoch from s.created_at)) order by s.id) from sent s where s.quote_id = q.id), '[]') sent
    from quotes q where q.desk_id = ${desk.id} order by q.id`
  const on = dateOn(desk)
  return {
    day: desk.day,
    quotes: rows.map((q) => {
      const step = dueStep({ status: q.status, requestedOn: q.requestedOn, steps: q.sent.filter((s) => s.step).length }, desk.day, on)
      return { ...q, due: step ? { step, body: followUp(step, q) } : null, tooOld: q.status === 'open' && !mayMessage(q.requestedOn, on) }
    }),
  }
}
