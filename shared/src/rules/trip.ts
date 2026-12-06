import type { Port, TripSegment } from '../schema/index.ts'
import { datePart, daysBetween, normDateTime } from './dates.ts'
import { RULES, type SegmentRuleId } from './ids.ts'

type Segment = Pick<TripSegment, 'SEGMENT_SEQUENCE' | 'PORT_ID' | 'ARRIVAL_DATETIME' | 'DEPARTURE_DATETIME'>

export type TripSummary = {
  startPortId: number | null
  endPortId: number | null
  /** Set only when `ports` is passed. */
  startPortName?: string | null
  endPortName?: string | null
  /** First segment's departure, `YYYY-MM-DDTHH:MM:SS`. */
  startDateTime: string | null
  /** Last segment's arrival, `YYYY-MM-DDTHH:MM:SS`. */
  endDateTime: string | null
  /** Calendar-date difference end − start. */
  nights: number | null
}

function ordered<T extends Pick<TripSegment, 'SEGMENT_SEQUENCE'>>(segments: readonly T[]): T[] {
  return [...segments].sort((a, b) => a.SEGMENT_SEQUENCE - b.SEGMENT_SEQUENCE)
}

/**
 * Start/end port, start/end datetime and nights, derived from the ordered segments.
 * With fewer than 2 segments (or a missing datetime) the affected parts are null.
 */
export function tripSummary(
  segments: readonly Segment[],
  ports?: readonly Pick<Port, 'PORT_ID' | 'PORT_NAME'>[],
): TripSummary {
  const list = ordered(segments)
  const first = list.length >= 2 ? list[0] : undefined
  const last = list.length >= 2 ? list[list.length - 1] : undefined
  const startDateTime = first?.DEPARTURE_DATETIME ? normDateTime(first.DEPARTURE_DATETIME) : null
  const endDateTime = last?.ARRIVAL_DATETIME ? normDateTime(last.ARRIVAL_DATETIME) : null
  const summary: TripSummary = {
    startPortId: first?.PORT_ID ?? null,
    endPortId: last?.PORT_ID ?? null,
    startDateTime,
    endDateTime,
    nights: startDateTime && endDateTime ? daysBetween(startDateTime, endDateTime) : null,
  }
  if (ports) {
    const name = (id: number | null) => ports.find((p) => p.PORT_ID === id)?.PORT_NAME ?? null
    summary.startPortName = name(summary.startPortId)
    summary.endPortName = name(summary.endPortId)
  }
  return summary
}

/** Trip start date `YYYY-MM-DD` (for age checks), or null. */
export function tripStartDate(summary: Pick<TripSummary, 'startDateTime'>): string | null {
  return summary.startDateTime ? datePart(summary.startDateTime) : null
}

export type SegmentProblem = {
  /** Position in the ordered list; null for list-level problems. */
  index: number | null
  field: 'arrival' | 'departure' | 'port' | 'segments'
  rule: SegmentRuleId
}

/** Itinerary checks (W2): returns every problem, empty when valid. */
export function validateSegments(segments: readonly Segment[]): SegmentProblem[] {
  const list = ordered(segments)
  const problems: SegmentProblem[] = []
  if (list.length < 2) problems.push({ index: null, field: 'segments', rule: RULES.SEG_MIN_TWO })
  const lastIndex = list.length - 1
  list.forEach((seg, i) => {
    const arrival = seg.ARRIVAL_DATETIME ? normDateTime(seg.ARRIVAL_DATETIME) : null
    const departure = seg.DEPARTURE_DATETIME ? normDateTime(seg.DEPARTURE_DATETIME) : null
    const isFirst = i === 0
    const isLast = i === lastIndex && list.length >= 2
    if (isFirst && arrival) problems.push({ index: i, field: 'arrival', rule: RULES.SEG_FIRST_HAS_ARRIVAL })
    if (isLast && departure) problems.push({ index: i, field: 'departure', rule: RULES.SEG_LAST_HAS_DEPARTURE })
    if (!isFirst && !arrival) problems.push({ index: i, field: 'arrival', rule: RULES.SEG_MISSING_ARRIVAL })
    if (!isLast && !departure) problems.push({ index: i, field: 'departure', rule: RULES.SEG_MISSING_DEPARTURE })
    if (arrival && departure && departure <= arrival) {
      problems.push({ index: i, field: 'departure', rule: RULES.SEG_DEPARTURE_NOT_AFTER_ARRIVAL })
    }
    const prev = i > 0 ? list[i - 1] : undefined
    if (prev) {
      const prevDeparture = prev.DEPARTURE_DATETIME ? normDateTime(prev.DEPARTURE_DATETIME) : null
      if (arrival && prevDeparture && arrival <= prevDeparture) {
        problems.push({ index: i, field: 'arrival', rule: RULES.SEG_ARRIVAL_NOT_AFTER_PREVIOUS })
      }
      if (seg.PORT_ID === prev.PORT_ID) problems.push({ index: i, field: 'port', rule: RULES.SEG_SAME_PORT_TWICE })
    }
  })
  return problems
}

export type TripSpan = { startDateTime: string; endDateTime: string }

/** R3: half-open overlap, so a same-day turnaround (06:00 off, 17:00 on) is allowed. */
export function tripsOverlap(a: TripSpan, b: TripSpan): boolean {
  const as = normDateTime(a.startDateTime)
  const ae = normDateTime(a.endDateTime)
  const bs = normDateTime(b.startDateTime)
  const be = normDateTime(b.endDateTime)
  return as < be && bs < ae
}

/** R3: first trip in `others` (same ship, candidate excluded by caller) that overlaps `candidate`. */
export function findOverlappingTrip<T extends TripSpan>(candidate: TripSpan, others: readonly T[]): T | undefined {
  return others.find((t) => tripsOverlap(candidate, t))
}
