import type { Kind, Status } from './rules'

export type Reply = {
  id: number; day: number; body: string; kind: Kind | null; sortedBy: 'rule' | 'ai' | 'owner' | null
  why: string | null; facts: number[]; draft: string | null; warning: string | null; handled: boolean; at: number
}
export type Sent = { id: number; day: number; step: number | null; body: string; at: number }
export type Quote = {
  id: number; name: string; job: string; price: number; lines: string[]; requestedOn: string; status: Status
  replies: Reply[]; sent: Sent[]
  /** The follow-up due today, already written, or nothing. */
  due: { step: number; body: string } | null
  tooOld: boolean
}
export type Desk = { day: number; quotes: Quote[] }
