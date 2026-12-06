import { datePart } from './dates.ts'

/** Default passenger portal password: DOB as `YYYYMMDD` (PENDING.md A5). */
export function defaultPassengerPassword(dob: string): string {
  return datePart(dob).replaceAll('-', '')
}
