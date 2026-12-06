import { formatDate } from '@care/shared/rules'

/** DESIGN.md §Money / DateTime: an empty value is shown as an em dash. */
export const EMPTY_VALUE = 'None'

/** `12 Apr 2026, 17:00` from a ship-local `YYYY-MM-DDTHH:MM:SS`; `12 Apr 2026` from a date. */
export function formatDateTime(value: string): string {
  const time = value.length >= 16 && value[10] === 'T' ? value.slice(11, 16) : null
  return time ? `${formatDate(value)}, ${time}` : formatDate(value)
}
