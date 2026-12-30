/** The fixed rules. No AI in this file, on purpose: dates, limits and stopping never depend on a guess. */
export const KINDS = ['yes', 'question', 'price', 'later', 'no', 'stop'] as const
export type Kind = (typeof KINDS)[number]
export type Status = 'open' | 'talking' | 'yes' | 'no' | 'later' | 'stopped'

/** Days of our own messages, counted from our first one. Three, then we stop. */
export const MESSAGE_DAYS = [1, 6, 13]
/** The days the demo jumps between. */
export const DEMO_DAYS = [1, 3, 6, 7, 13]

export const statusFor: Record<Kind, Status> = {
  yes: 'yes', question: 'talking', price: 'talking', later: 'later', no: 'no', stop: 'stopped',
}

export function addDays(date: string, days: number) {
  return new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10)
}

/** Canada's anti-spam law: asking for a quote gives implied consent for six months. A short month ends on its last day. */
export function consentEnds(requestedOn: string) {
  const [y, m, d] = requestedOn.split('-').map(Number)
  const lastDay = new Date(Date.UTC(y, m + 6, 0)).getUTCDate()
  return new Date(Date.UTC(y, m + 5, Math.min(d, lastDay))).toISOString().slice(0, 10)
}

export const mayMessage = (requestedOn: string, on: string) => on < consentEnds(requestedOn)

/** Which follow-up is due today: 1, 2, 3 or nothing. Anyone who has answered never gets another. */
export function dueStep(quote: { status: Status; requestedOn: string; steps: number }, day: number, on: string) {
  if (quote.status !== 'open' || !mayMessage(quote.requestedOn, on)) return null
  const next = MESSAGE_DAYS[quote.steps]
  return next !== undefined && day >= next ? quote.steps + 1 : null
}

/**
 * YOUR PIECE. Which day does this customer's next follow-up go out?
 * `steps` is how many follow-ups they have had. No messages yet: day 1. One: day 6. Two: day 13. Three: null, we stop.
 * Use MESSAGE_DAYS, so changing the list changes this too. Check it with: npm run test:mine
 */
export function nextMessageDay(steps: number): number | null {
  void steps
  return null
}

/** A plain "stop" is obeyed by code. The AI is not asked. */
export function saysStop(text: string) {
  const plain = text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim()
  return /^(please )?(stop|unsubscribe|arret|arretez|desabonner|desabonnement)( please| thanks| thank you| merci)?$/.test(plain)
    || /\b(unsubscribe|remove me|take me off|leave me alone|lose my number|(stop|quit) (texting|messaging|emailing|contacting)|(don t|dont|do not) (text|message|email|contact) me)\b/.test(plain)
}

/** Two different everyday French words are enough. Code tells the free AI the language, because it sometimes missed it. */
export function isFrench(text: string) {
  const words = text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[a-z]+/g) ?? []
  const french = /^(je|tu|vous|nous|est|et|les|une|des|du|pas|non|oui|merci|bonjour|moi|mais|trop|cher|pour|avec|quand|que|quelle?|avez|pouvez|cet|cette|ete|etre|avoir|maintenant|combien|plafond|peinture)$/
  return new Set(words.filter((w) => french.test(w))).size >= 2
}

/** Every number in a draft (2400, 2,400 or the French 2 400) must already be in the quote or in the customer's own words. Returns the ones that aren't. */
export function strangeNumbers(draft: string, known: string) {
  const numbers = (text: string) => (text.match(/(?:\d{1,3}(?:[,\u0020\u00a0\u202f]\d{3})+(?!\d)|\d+)(?:\.\d+)?/g) ?? []).map((n) => String(Number(n.replace(/[^\d.]/g, ''))))
  const allowed = new Set(numbers(known))
  return [...new Set(numbers(draft).filter((n) => !allowed.has(n)))]
}

/** The AI leaves this where the quote has no answer. Nothing goes out while it is still there. */
export const BLANK = '___'
export const hasBlank = (text: string) => text.includes(BLANK)
