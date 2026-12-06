import type { Passenger } from '../schema/index.ts'
import { ageOn } from './age.ts'

/** Guests aged 5+ at trip start use a bed; under-5s never do (R2). */
export const BED_MIN_AGE = 5

export type Occupant = Pick<Passenger, 'DATE_OF_BIRTH'>
export type CapacityResult = { ok: boolean; bedsUsed: number; numBeds: number }

export function usesBed(dob: string, tripStartDate: string): boolean {
  return ageOn(dob, tripStartDate) >= BED_MIN_AGE
}

/** R2: guests aged 5+ in a cabin ≤ its type's NUM_BEDS. */
export function cabinCapacityCheck(
  numBeds: number,
  occupants: readonly Occupant[],
  tripStartDate: string,
): CapacityResult {
  const bedsUsed = occupants.filter((o) => usesBed(o.DATE_OF_BIRTH, tripStartDate)).length
  return { ok: bedsUsed <= numBeds, bedsUsed, numBeds }
}

/** R2 before assigning: `bedsUsed` is the count before adding `newOccupant`. Under-5s always fit. */
export function canAddOccupant(
  numBeds: number,
  currentOccupants: readonly Occupant[],
  newOccupant: Occupant,
  tripStartDate: string,
): CapacityResult {
  const { bedsUsed } = cabinCapacityCheck(numBeds, currentOccupants, tripStartDate)
  const needs = usesBed(newOccupant.DATE_OF_BIRTH, tripStartDate) ? 1 : 0
  return { ok: bedsUsed + needs <= numBeds, bedsUsed, numBeds }
}
