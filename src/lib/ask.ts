import 'server-only'
import { createHash } from 'node:crypto'
import { AiError, answerSchema, askClaude, type Answer } from './ai'
import { db } from './db'
import { today } from './desk'
import { systemPrompt } from './prompt'

const dailyLimit = () => Number(process.env.AI_DAILY_LIMIT) || 200

/** Asks Claude, but reuses a saved answer to the same question and stops at the daily limit. */
export async function askOnce(question: string): Promise<Answer> {
  const key = createHash('sha256').update([process.env.AI_RUNNER, process.env.AI_MODEL, systemPrompt, question].join('\n')).digest('hex')
  const [saved] = await db()<{ answer: unknown }[]>`select answer from ai_answers where key = ${key}`
  const known = answerSchema.safeParse(saved?.answer)
  if (known.success) return known.data

  // One statement, so two visitors at the same moment can't both take the last call.
  const [allowed] = await db()`
    insert into ai_days (day, calls) values (${today()}, 1)
    on conflict (day) do update set calls = ai_days.calls + 1 where ai_days.calls < ${dailyLimit()}
    returning calls`
  if (!allowed) throw new AiError('The AI has reached its limit for today')

  const answer = await askClaude(question)
  await db()`insert into ai_answers (key, answer) values (${key}, ${db().json(answer)}) on conflict do nothing`
  return answer
}
