import { parseDate } from './dates.ts'
import { toCents } from './money.ts'

const MINUS = '−'
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** `$1,240.00`; negatives `−$50.00` (U+2212). */
export function formatMoney(n: number): string {
  const cents = toCents(n)
  const abs = Math.abs(cents)
  const dollars = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const body = `$${dollars}.${String(abs % 100).padStart(2, '0')}`
  return cents < 0 ? `${MINUS}${body}` : body
}

/** `12 Apr 2026` from a date or datetime. */
export function formatDate(value: string): string {
  const { year, month, day } = parseDate(value)
  return `${day} ${MONTHS[month - 1]} ${year}`
}

/** `12 to 19 Apr 2026`, `28 Apr to 3 May 2026`, `28 Dec 2026 to 4 Jan 2027`. */
export function formatDateRange(start: string, end: string): string {
  const a = parseDate(start)
  const b = parseDate(end)
  if (a.year !== b.year) return `${formatDate(start)} to ${formatDate(end)}`
  if (a.month !== b.month) return `${a.day} ${MONTHS[a.month - 1]} to ${formatDate(end)}`
  if (a.day === b.day) return formatDate(start)
  return `${a.day} to ${formatDate(end)}`
}

/** `1 night`, `7 nights`. */
export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`
}
