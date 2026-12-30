import { describe, expect, it } from 'vitest'
import { addDays, consentEnds, dueStep, hasBlank, isFrench, mayMessage, saysStop, strangeNumbers, type Status } from './rules'

const quote = (over: Partial<{ status: Status; requestedOn: string; steps: number }> = {}) => ({ status: 'open' as Status, requestedOn: '2026-10-01', steps: 0, ...over })

describe('who gets a message', () => {
  it('sends on days 1, 6 and 13, then never again', () => {
    expect(dueStep(quote(), 1, '2026-12-30')).toBe(1)
    expect(dueStep(quote({ steps: 1 }), 5, '2027-01-03')).toBeNull()
    expect(dueStep(quote({ steps: 1 }), 6, '2027-01-04')).toBe(2)
    expect(dueStep(quote({ steps: 2 }), 13, '2027-01-11')).toBe(3)
    expect(dueStep(quote({ steps: 3 }), 30, '2027-01-28')).toBeNull()
  })
  it('leaves anyone who has answered alone', () => {
    for (const status of ['talking', 'yes', 'no', 'later', 'stopped'] as const) expect(dueStep(quote({ status, steps: 1 }), 13, '2027-01-11')).toBeNull()
  })
  it('stops six months after the customer asked, on that very day', () => {
    expect(consentEnds('2026-07-15')).toBe('2027-01-15')
    expect(consentEnds('2026-08-31')).toBe('2027-02-28')
    expect(mayMessage('2026-07-15', '2027-01-14')).toBe(true)
    expect(mayMessage('2026-07-15', '2027-01-15')).toBe(false)
    expect(dueStep(quote({ requestedOn: '2026-06-01' }), 1, '2026-12-30')).toBeNull()
  })
  it('crosses the new year', () => expect(addDays('2026-12-30', 5)).toBe('2027-01-04'))
})

describe('stop', () => {
  it.each(['STOP', 'stop.', 'Please stop', 'Unsubscribe', 'ARRÊT', 'take me off your list', "Don't text me again", 'Quit messaging me', 'How did you get this number, leave me alone'])('obeys "%s"', (t) => expect(saysStop(t)).toBe(true))
  it.each(['Can you stop by on Tuesday?', 'Does the price include the bus stop side?', 'We had to stop, money is tight'])('does not trip on "%s"', (t) => expect(saysStop(t)).toBe(false))
})

describe('drafts', () => {
  it('catches a number that is in neither the quote nor the message', () => {
    expect(strangeNumbers('I can do it for $2,100', '$2,400 for two coats')).toEqual(['2100'])
    expect(strangeNumbers('The $2,400.00 covers 2 rooms', 'price 2400, 2 rooms')).toEqual([])
  })
  it.each(['Non merci', "C'est bon pour moi, on commence quand?", 'pas maintenant, peut-être cet été', "On accepte. Merci d'avoir relancé!", 'Laissez-moi tranquille, merci'])('knows "%s" is French', (t) => expect(isFrench(t)).toBe(true))
  it.each(['Sounds good, merci!', 'Is the paint safe for cats', 'pour it on, no rush', 'Can Ben do it?'])('knows "%s" is not', (t) => expect(isFrench(t)).toBe(false))
  it('reads French prices', () => {
    expect(strangeNumbers('Il coûte 2 400 $', 'price 2400')).toEqual([])
    expect(strangeNumbers('Il coûte 2 100 $', 'price 2400')).toEqual(['2100'])
  })
  it('spots a blank the owner has to fill', () => expect(hasBlank('We finish in ___ days')).toBe(true))
})
