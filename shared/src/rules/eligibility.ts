import type { Entertainment, Package } from '../schema/index.ts'
import { ageOn } from './age.ts'
import { BED_MIN_AGE } from './capacity.ts'
import { RULES } from './ids.ts'

/** Packages are sold only to guests aged 5+ (R6). */
export const PACKAGE_MIN_AGE = BED_MIN_AGE

export type EligibilityResult<R extends string> =
  | { ok: true }
  | { ok: false; rule: R; minAge: number; age: number }

export type PackageEligibility = EligibilityResult<typeof RULES.R6_PACKAGE_AGE>
export type EntertainmentEligibility = EligibilityResult<typeof RULES.ENT_MIN_AGE>

/** R6: age at trip start must be ≥ 5 and ≥ MIN_AGE when set. `minAge` is the bound that failed. */
export function packageEligibility(
  pkg: Pick<Package, 'MIN_AGE'>,
  dob: string,
  tripStartDate: string,
): PackageEligibility {
  const age = ageOn(dob, tripStartDate)
  const minAge = Math.max(PACKAGE_MIN_AGE, pkg.MIN_AGE ?? 0)
  if (age >= minAge) return { ok: true }
  return { ok: false, rule: RULES.R6_PACKAGE_AGE, minAge: age < PACKAGE_MIN_AGE ? PACKAGE_MIN_AGE : minAge, age }
}

/** Entertainment MIN_AGE (PENDING.md A4): age on `date` (the reservation date) ≥ MIN_AGE when set. */
export function entertainmentEligibility(
  ent: Pick<Entertainment, 'MIN_AGE'>,
  dob: string,
  date: string,
): EntertainmentEligibility {
  if (ent.MIN_AGE === null) return { ok: true }
  const age = ageOn(dob, date)
  if (age >= ent.MIN_AGE) return { ok: true }
  return { ok: false, rule: RULES.ENT_MIN_AGE, minAge: ent.MIN_AGE, age }
}
