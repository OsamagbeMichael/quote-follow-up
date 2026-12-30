import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { z } from 'zod'
import { systemPrompt, userPrompt, type SortInput } from './prompt.ts'
import { KINDS, saysStop, strangeNumbers, type Kind } from './rules.ts'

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
export async function sortReply(input: SortInput, ask: (question: string) => Promise<Answer> = askClaude): Promise<Sorted> {
  if (saysStop(input.reply)) return { kind: 'stop', sortedBy: 'rule', why: 'Asked for no more messages', draft: null, facts: [], warning: null }
  return check(await ask(userPrompt(input)), input)
}

export const askClaude = (question: string) =>
  process.env.AI_RUNNER === 'claude-code' && process.env.NODE_ENV !== 'production' ? claudeCode(question) : api(question)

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
