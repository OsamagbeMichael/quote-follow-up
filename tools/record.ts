/** Asks the AI about every scripted reply once and saves the answers. Run after changing the prompt or seed.ts: npm run record */
import { writeFileSync } from 'node:fs'
import { askAi, type Answer } from '../src/lib/ai.ts'
import { fingerprint, scriptedQuestions } from '../src/lib/recorded.ts'
import old from '../src/lib/recorded.json' with { type: 'json' }

const known: Record<string, Answer> = { ...(old as Record<string, Answer>) }
// A second reply's question holds the first answer, so go round until nothing is missing.
for (;;) {
  const missing = scriptedQuestions(known).filter((q) => !known[fingerprint(q)])
  if (!missing.length) break
  console.log(`Asking ${missing.length}`)
  while (missing.length) await Promise.all(missing.splice(0, 4).map(async (q) => { known[fingerprint(q)] = await askAi(q) }))
}
const used = Object.fromEntries(scriptedQuestions(known).map((q) => [fingerprint(q), known[fingerprint(q)]]))
writeFileSync(new URL('../src/lib/recorded.json', import.meta.url), `${JSON.stringify(used, null, 2)}\n`)
console.log(`Saved ${Object.keys(used).length} answers`)
