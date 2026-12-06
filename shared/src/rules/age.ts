import { parseDate } from './dates.ts'

/**
 * Whole years old on `date` (a date or datetime). The birthday itself counts.
 * A 29 Feb birthday is reached on 1 Mar in non-leap years.
 */
export function ageOn(dob: string, date: string): number {
  const b = parseDate(dob)
  const d = parseDate(date)
  let age = d.year - b.year
  if (d.month < b.month || (d.month === b.month && d.day < b.day)) age -= 1
  return age
}
