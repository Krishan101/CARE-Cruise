import type { EntertainmentUnit, EntertainmentUnitDraft } from '@care/shared/api'
import { positiveInt } from './draft.ts'

export interface UnitValues {
  entertainmentId: string | null
  /** Assigned by the server on save; null for a new row. */
  unitSeq: number | null
  floor: string
}

export const unitValues = (u: EntertainmentUnit): UnitValues => ({
  entertainmentId: String(u.entertainmentId),
  unitSeq: u.unitSeq,
  floor: String(u.floorNumber),
})

export const unitDraftValues = (d: EntertainmentUnitDraft): UnitValues => ({
  entertainmentId: String(d.entertainmentId),
  unitSeq: null,
  floor: String(d.floorNumber),
})

export const unitKey = (u: EntertainmentUnit) => `${u.entertainmentId}-${u.unitSeq}`

export const toUnitDraft = (v: UnitValues): EntertainmentUnitDraft => ({ entertainmentId: Number(v.entertainmentId), floorNumber: positiveInt(v.floor)! })

export function unitError(v: UnitValues): { field: 'entertainmentId' | 'floor'; message: string } | null {
  if (!v.entertainmentId) return { field: 'entertainmentId', message: 'Pick an entertainment' }
  if (positiveInt(v.floor) === null) return { field: 'floor', message: 'Enter a floor number above 0' }
  return null
}
