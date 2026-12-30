import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { z } from 'zod'
import { openModelNotes, systemPrompt, userPrompt, type SortInput } from './prompt.ts'
import { isFrench, KINDS, saysStop, strangeNumbers, type Kind } from './rules.ts'

export const answerSchema = z.object({
  kind: z.enum(KINDS),
  why: z.string(),
  draft: z.string().nullable(),
  facts: z.array(z.number().int()),
  missing: z.string().nullable(),
})
export type Answer = z.infer<typeof answerSchema>

export type Sorted = { kind: Kind; sortedBy: 'rule' | 'ai'; why: string; draft: string | null; facts: number[]; warning: string | null }

export class AiError extends Error {}

/** One reply in, one checked answer out. Code decides a plain stop, and code checks whatever the AI wrote. */
export async function sortReply(input: SortInput, ask: (question: string) => Promise<Answer> = askAi): Promise<Sorted> {
  if (saysStop(input.reply)) return { kind: 'stop', sortedBy: 'rule', why: 'Asked for no more messages', draft: null, facts: [], warning: null }
  return check(await ask(userPrompt(input)), input)
}

/** AI_RUNNER picks who answers. The prompt, the answer's shape and the checks stay the same. */
export function askAi(question: string): Promise<Answer> {
  if (process.env.AI_RUNNER === 'groq') return groq(question)
  if (process.env.AI_RUNNER === 'claude-code' && process.env.NODE_ENV !== 'production') return claudeCode(question)
  return api(question)
}

export function check(answer: Answer, { job, price, lines, reply, history }: SortInput): Sorted {
  const draft = answer.kind === 'stop' ? null : answer.draft?.trim() || null
  const known = [job, price, ...lines, reply, ...history.map((t) => t.body)].join(' | ')
  const strange = draft ? strangeNumbers(draft, known) : []
  return {
    kind: answer.kind,
    sortedBy: 'ai',
    why: answer.why.slice(0, 120),
    draft,
    facts: [...new Set(answer.facts)].filter((n) => n >= 1 && n <= lines.length),
    warning: strange.length ? `Check this: ${strange.join(', ')} is not in the quote.` : (answer.missing ? `Fill in: ${answer.missing.slice(0, 300)}` : null),
  }
}

const replyIn = (question: string) => question.split('<reply>').at(-1)!.split('</reply>')[0]

// Groq's strict mode takes a smaller set of schema words than zod writes.
const groqSchema = z.toJSONSchema(answerSchema, {
  target: 'draft-7',
  override: ({ jsonSchema }) => { delete jsonSchema.minimum; delete jsonSchema.maximum },
})
delete groqSchema.$schema

/** An open model on Groq's free plan: about 10 questions a minute, so wait once if it says it is busy. */
async function groq(user: string, retry = true): Promise<Answer> {
  let response: Response
  try {
    response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'openai/gpt-oss-120b',
        messages: [{ role: 'system', content: systemPrompt + openModelNotes }, { role: 'user', content: user + (isFrench(replyIn(user)) ? '\n\nThe customer wrote in French. Write the draft in French.' : '') }],
        reasoning_effort: 'medium',
        max_completion_tokens: 2500,
        response_format: { type: 'json_schema', json_schema: { name: 'sorted_reply', strict: true, schema: groqSchema } },
      }),
      signal: AbortSignal.timeout(30_000),
    })
  } catch {
    throw new AiError('Groq could not be reached')
  }
  const wait = Number(response.headers.get('retry-after'))
  if (response.status === 429 && retry && wait > 0 && wait <= 20) {
    await new Promise((done) => setTimeout(done, wait * 1000))
    return groq(user, false)
  }
  const reply = await response.json().catch(() => null)
  if (!response.ok) throw new AiError(`Groq failed (${response.status}): ${String(reply?.error?.message ?? 'no reason given').slice(0, 300)}`)
  try {
    return answerSchema.parse(JSON.parse(reply.choices[0].message.content))
  } catch {
    throw new AiError(`Groq gave no usable answer (${reply?.choices?.[0]?.finish_reason})`)
  }
}

async function api(user: string): Promise<Answer> {
  try {
    const reply = await new Anthropic({ timeout: 60_000 }).beta.messages.parse({
      model: process.env.AI_MODEL || 'claude-opus-5-6',
      max_tokens: 8000,
      system: [{ type: 'text', text: systemPrompt, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: user }],
      output_config: { effort: 'low', format: zodOutputFormat(answerSchema) },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    })
    if (reply.stop_reason !== 'end_turn' || !reply.parsed_output) throw new AiError(`No usable answer (${reply.stop_reason})`)
    return reply.parsed_output
  } catch (error) {
    if (error instanceof AiError) throw error
    if (error instanceof Anthropic.AuthenticationError) throw new AiError('The Claude API sign-in did not work')
    if (error instanceof Anthropic.RateLimitError) throw new AiError('The Claude API is busy or over its limit')
    if (error instanceof Anthropic.APIError) throw new AiError(`The Claude API failed: ${error.message}`)
    throw new AiError(`The answer could not be read: ${error instanceof Error ? error.message : error}`)
  }
}

/** Uses this Mac's Claude Code sign-in and its usage limit. For trying the demo here, never for a live site. */
function claudeCode(user: string) {
  return new Promise<Answer>((resolve, reject) => {
    const run = spawn('claude', [
      '--print', '--restricted', '--tools', '', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence',
      '--output-format', 'json', '--model', process.env.AI_MODEL || 'sonnet', '--effort', 'low',
      '--system-prompt', systemPrompt, '--json-schema', JSON.stringify(z.toJSONSchema(answerSchema, { target: 'draft-7' })),
    ], { cwd: tmpdir(), timeout: 90_000 })
    let out = '', err = ''
    run.stdout.on('data', (d) => (out += d))
    run.stderr.on('data', (d) => (err += d))
    run.on('error', () => reject(new AiError('Claude Code is not installed here')))
    run.on('close', () => {
      try {
        const reply = JSON.parse(out)
        if (reply.is_error) throw new Error(String(reply.result).slice(0, 200))
        resolve(answerSchema.parse(reply.structured_output))
      } catch (error) {
        reject(new AiError(`Claude Code failed: ${err.slice(-200) || (error instanceof Error ? error.message : error)}`))
      }
    })
    run.stdin.end(user)
  })
}
