import { createHash } from 'node:crypto'
import { followUp } from './business.ts'
import { systemPrompt, userPrompt, type SortInput } from './prompt.ts'
import answers from './recorded.json' with { type: 'json' }
import { hasBlank, saysStop } from './rules.ts'
import { seeds } from './seed.ts'

export type Recorded = Record<string, { draft: string | null }>

/** The same rules and the same question always give the same fingerprint. */
export const fingerprint = (question: string) => createHash('sha256').update(`${systemPrompt}\n${question}`).digest('hex')

/** Answers the AI gave once, before the demo went online. They cover the replies written in seed.ts. */
export const recordedAnswer = (question: string): unknown => (answers as Recorded)[fingerprint(question)]

/** Every question the scripted replies lead to, when the owner approves each message without changing it. */
export function scriptedQuestions(known: Recorded = answers as Recorded): string[] {
  return seeds.flatMap((seed) => {
    const questions: string[] = []
    const history: SortInput['history'] = [{ from: 'owner', body: followUp(1, seed) }]
    for (const [i, reply] of (seed.replies ?? []).entries()) {
      if (saysStop(reply.body)) break
      if (i === 0 && reply.day > 6) history.push({ from: 'owner', body: followUp(2, seed) })
      const question = userPrompt({ ...seed, history, reply: reply.body })
      questions.push(question)
      const draft = known[fingerprint(question)]?.draft
      if (!draft || hasBlank(draft)) break // what the owner fills in can't be known ahead
      history.push({ from: 'customer', body: reply.body }, { from: 'owner', body: draft })
    }
    return questions
  })
}
