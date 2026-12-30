import { expect, it } from 'vitest'
import { MESSAGE_DAYS, nextMessageDay } from './rules'

it('starts on day 1', () => expect(nextMessageDay(0)).toBe(1))
it('then day 6', () => expect(nextMessageDay(1)).toBe(6))
it('then day 13', () => expect(nextMessageDay(2)).toBe(13))
it('stops after the last one', () => expect(nextMessageDay(MESSAGE_DAYS.length)).toBeNull())
