import { Text } from '@astryxdesign/core/Text'
import { formatDate, formatDateRange } from '@care/shared/rules'
import { EMPTY_VALUE, formatDateTime } from './formatDateTime.ts'

/**
 * A date or ship-local datetime (24h), tabular figures. Empty value renders an em dash.
 * `mode="date"` drops the time from a datetime.
 * Usage: `<DateTime value="2026-04-12T17:00:00" />` → 12 Apr 2026, 17:00
 */
export function DateTime({ value, mode = 'auto' }: { value: string | null | undefined; mode?: 'auto' | 'date' }) {
  if (!value) return <Text color="inherit">{EMPTY_VALUE}</Text>
  return <Text hasTabularNumbers color="inherit">{mode === 'date' ? formatDate(value) : formatDateTime(value)}</Text>
}

/**
 * A date range, `12 to 19 Apr 2026`.
 * Usage: `<DateRange start={trip.summary.startDateTime} end={trip.summary.endDateTime} />`
 */
export function DateRange({ start, end }: { start: string | null | undefined; end: string | null | undefined }) {
  if (!start || !end) return <Text color="inherit">{EMPTY_VALUE}</Text>
  return <Text hasTabularNumbers color="inherit">{formatDateRange(start, end)}</Text>
}
