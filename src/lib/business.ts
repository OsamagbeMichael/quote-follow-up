/** The invented painting company. The phone number is from the 555-01xx range kept for fiction. */
export const business = {
  name: 'Dry by Friday Painting',
  owner: 'Sam',
  phone: '613-555-0142',
  address: '100 Example Street, Ottawa ON',
}

/** Who is writing, where they are, and how to stop. Added by code to every message, so it can't be left out. */
export const footer = `${business.name}, ${business.address}, ${business.phone}. Reply STOP to end messages.`
export const withFooter = (text: string) => `${text.trim()}\n\n${footer}`

export const dollars = (n: number) => `$${n.toLocaleString('en-CA')}`
export const firstName = (name: string) => name.split(' ')[0]

/** The three follow-ups. Written once by a person, filled in by code. */
export function followUp(step: number, quote: { name: string; job: string; price: number }) {
  const hi = `Hi ${firstName(quote.name)}, it's ${business.owner} from ${business.name}.`
  return [
    `${hi} I sent you a ${dollars(quote.price)} quote for your ${quote.job}. Do you still want it done? A yes, a no or a question all help me.`,
    `${hi} Is anything in the quote for your ${quote.job} holding you up? If it's the price or the timing, tell me and I'll give you a straight answer.`,
    `${hi} Should I close the quote for your ${quote.job}? Either way is fine. I won't ask again after this.`,
  ][step - 1]
}
