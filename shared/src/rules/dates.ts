// Ship-local naive dates and datetimes. Never touches the system timezone:
// strings are parsed by hand and day arithmetic uses Date.UTC only.

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})/
const DATETIME_RE = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/

export type DateParts = { year: number; month: number; day: number }

/** Parse `YYYY-MM-DD` (or the date part of a datetime). Throws on bad input. */
export function parseDate(value: string): DateParts {
  const m = DATE_RE.exec(value)
  if (!m) throw new RangeError(`Invalid date: ${value}`)
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) }
}

/** `YYYY-MM-DD` part of a date or datetime string. */
export function datePart(value: string): string {
  const { year, month, day } = parseDate(value)
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/** Normalise a datetime to `YYYY-MM-DDTHH:MM:SS` so strings compare correctly. */
export function normDateTime(value: string): string {
  const m = DATETIME_RE.exec(value)
  if (!m) throw new RangeError(`Invalid datetime: ${value}`)
  return `${m[1]}T${m[2]}:${m[3]}:${m[4] ?? '00'}`
}

/** Calendar days from date `a` to date `b` (b − a). */
export function daysBetween(a: string, b: string): number {
  const pa = parseDate(a)
  const pb = parseDate(b)
  const ua = Date.UTC(pa.year, pa.month - 1, pa.day)
  const ub = Date.UTC(pb.year, pb.month - 1, pb.day)
  return Math.round((ub - ua) / 86_400_000)
}
