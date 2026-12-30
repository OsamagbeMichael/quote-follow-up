import 'server-only'
import { AiError, answerSchema, askAi, type Answer } from './ai'
import { db } from './db'
import { today } from './desk'
import { fingerprint, recordedAnswer } from './recorded'

const dailyLimit = () => Number(process.env.AI_DAILY_LIMIT) || 90

/** Uses a recorded or saved answer when there is one. Only a new question goes to the AI, up to the daily limit. */
export async function askOnce(question: string): Promise<Answer> {
  const recorded = answerSchema.safeParse(recordedAnswer(question))
  if (recorded.success) return recorded.data

  const key = [process.env.AI_RUNNER, process.env.AI_MODEL, fingerprint(question)].join(':')
  const [saved] = await db()<{ answer: unknown }[]>`select answer from ai_answers where key = ${key}`
  const known = answerSchema.safeParse(saved?.answer)
  if (known.success) return known.data

  // One statement, so two visitors at the same moment can't both take the last call.
  const [allowed] = await db()`
    insert into ai_days (day, calls) values (${today()}, 1)
    on conflict (day) do update set calls = ai_days.calls + 1 where ai_days.calls < ${dailyLimit()}
    returning calls`
  if (!allowed) throw new AiError('The AI has reached its limit for today')

  const answer = await askAi(question)
  await db()`insert into ai_answers (key, answer) values (${key}, ${db().json(answer)}) on conflict do nothing`
  return answer
}
