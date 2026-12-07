import type { Cabin, CabinDraft } from '@care/shared/api'
import { MAX_LEN } from '@care/shared/schema'
import type { Location } from '@care/shared/schema'
import { rowStatus, positiveInt } from './draft.ts'
import type { DraftRow } from './draft.ts'

/** One editable cabin row: cell text as typed, pickers as ids. */
export interface CabinValues {
  stateroomId: number | null
  deck: string
  cabinNumber: string
  typeId: string | null
  location: Location | null
}

export const cabinValues = (c: Cabin): CabinValues => ({
  stateroomId: c.stateroomId,
  deck: String(c.deckNumber),
  cabinNumber: c.cabinNumber,
  typeId: String(c.stateroomTypeId),
  location: c.location,
})

export const draftToValues = (d: CabinDraft): CabinValues => ({
  stateroomId: null,
  deck: String(d.deckNumber),
  cabinNumber: d.cabinNumber,
  typeId: String(d.stateroomTypeId),
  location: d.location,
})

export const blankCabin = (): CabinValues => ({ stateroomId: null, deck: '', cabinNumber: '', typeId: null, location: null })

/** Only call on a row with no errors. */
export const toCabinDraft = (v: CabinValues): CabinDraft => ({
  deckNumber: positiveInt(v.deck)!,
  cabinNumber: v.cabinNumber.trim(),
  stateroomTypeId: Number(v.typeId),
  location: v.location!,
})

/** Matches the server: UNIQUE(SHIP_ID, CABIN_NUMBER), compared case-insensitively. */
export const cabinKey = (n: string) => n.trim().toUpperCase()

export const duplicateMessage = (cabinNumber: string) => `Cabin ${cabinNumber.trim()} is already on this ship`

export interface CellError {
  field: 'deck' | 'cabinNumber' | 'typeId' | 'location'
  message: string
}

const CABIN_MAX = MAX_LEN['AK_STATEROOM.CABIN_NUMBER']

/**
 * The first problem on each new or changed row, checked before Save (the server checks
 * again). Duplicates: unchanged rows keep their numbers; new and changed rows claim
 * theirs in table order, and the second claimant of a number is flagged.
 */
export function cabinErrors(rows: DraftRow<CabinValues>[]): Record<string, CellError> {
  const out: Record<string, CellError> = {}
  const dirty = rows.filter((r) => rowStatus(r) !== 'saved')
  const taken = new Set(rows.filter((r) => rowStatus(r) === 'saved').map((r) => cabinKey(r.values.cabinNumber)))
  for (const r of dirty) {
    const v = r.values
    const number = v.cabinNumber.trim()
    let error: CellError | null = null
    if (positiveInt(v.deck) === null) error = { field: 'deck', message: 'Enter a deck number above 0' }
    else if (!number) error = { field: 'cabinNumber', message: 'Enter a cabin number' }
    else if (number.length > CABIN_MAX) error = { field: 'cabinNumber', message: `Use at most ${CABIN_MAX} characters` }
    else if (taken.has(cabinKey(number))) error = { field: 'cabinNumber', message: duplicateMessage(number) }
    else if (!v.typeId) error = { field: 'typeId', message: 'Pick a stateroom type' }
    else if (!v.location) error = { field: 'location', message: 'Pick a location' }
    if (number) taken.add(cabinKey(number))
    if (error) out[r.key] = error
  }
  return out
}

export interface BulkRange {
  deck: string
  from: string
  to: string
  step: string
}

export const MAX_BULK = 500

/** Cabin numbers from a bulk-add range, or a reason the range can't be used. */
export function bulkNumbers(r: BulkRange): { numbers: string[] } | { error: string; field: keyof BulkRange } {
  if (positiveInt(r.deck) === null) return { error: 'Enter a deck number above 0', field: 'deck' }
  const from = positiveInt(r.from)
  const to = positiveInt(r.to)
  if (from === null) return { error: 'Enter the first cabin number', field: 'from' }
  if (to === null) return { error: 'Enter the last cabin number', field: 'to' }
  if (to < from) return { error: 'The last number must not be below the first', field: 'to' }
  const step = r.step.trim() === '' ? 1 : positiveInt(r.step)
  if (step === null) return { error: 'Enter a step of 1 or more', field: 'step' }
  const count = Math.floor((to - from) / step) + 1
  if (count > MAX_BULK) return { error: `Add at most ${MAX_BULK} cabins at a time`, field: 'to' }
  if (String(to).length > CABIN_MAX) return { error: `Use at most ${CABIN_MAX} digits`, field: 'to' }
  const numbers: string[] = []
  for (let n = from; n <= to; n += step) numbers.push(String(n))
  return { numbers }
}

/** `901, 903, 905 … 939` (the first three and the last when there are more than six). */
export function previewList(numbers: string[]): string {
  if (numbers.length <= 6) return numbers.join(', ')
  return `${numbers.slice(0, 3).join(', ')} … ${numbers[numbers.length - 1]}`
}

/** `905 and 907`, `905, 907 and 909`. */
export function andList(items: string[]): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}
