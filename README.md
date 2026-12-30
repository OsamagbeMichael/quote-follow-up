# Quote follow-up (demo: Dry by Friday Painting)

A painter has 25 quotes and no answers. This sends at most three follow-ups, sorts the replies with AI, and drafts each answer. The owner approves everything. **The company and its customers are invented, and nothing is really sent.**

**Try it:** https://quote-follow-up-beta.vercel.app

Next.js 16, TypeScript, Tailwind, Postgres 17. The AI is swappable: an open model on Groq, or Claude.

## Run it
| Command | What it does |
|---|---|
| `docker compose up -d` | Starts this project's own database on port 5442. Safe to repeat. |
| `cp -n .env.example .env` | Makes your settings file. `-n` means it never overwrites one you have. |
| `npm install` | Downloads the packages into `node_modules`. |
| `npm run dev` | Opens the site on http://localhost:3090. Ctrl+C stops it. |
| `npm test` | 39 checks on the rules and on what the AI is allowed to say. No AI is called. |
| `npm run test:mine` | Checks `nextMessageDay`, the practice function. |
| `npm run record` | Asks the AI about any scripted reply that has no recorded answer yet. Run it after changing the prompt or `seed.ts`. |
| `npm run score` | Sends 39 labelled replies to the real AI and prints what it got wrong, including made-up claims and the wrong language. Add `-- --short` for the 24 riskiest. Uses your AI plan or credit. |

`AI_RUNNER` in `.env` picks who answers: `claude-code` uses this Mac's Claude Code and its usage limit, for trying it here only. `groq` uses an open model (`openai/gpt-oss-120b`) on Groq's free plan. `api` uses the paid Claude API. Only `groq` and `api` work online.

## Keeping the AI free
- The scripted replies use answers that Claude gave once, before launch (`src/lib/recorded.json`). Only new questions go to the live AI.
- The same question is only asked once: answers are saved in `ai_answers` for a week.
- `AI_DAILY_LIMIT` caps AI calls a day for all visitors together (90 if not set).
- When the AI can't answer, the owner sorts the reply by hand and the demo carries on.

## Already had the database running?
`db/*.sql` files only run on a new, empty database. To add the newer tables to an old one, run `db/002_ai.sql` once.
