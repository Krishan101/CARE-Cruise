import type { Segment, SegmentInput } from '@care/shared/api'
import { normDateTime, ruleMessage, tripSummary, validateSegments } from '@care/shared/rules'
import type { SegmentProblem } from '@care/shared/rules'

/** One editable port call. Empty strings mean "not filled in yet". */
export interface DraftRow {
  key: string
  portId: string
  arrival: string
  departure: string
  /** Added in this draft. Only these can be removed before B2 (DESIGN signed-off decision 2). */
  isNew: boolean
  /** The user has changed something in this row, so missing values are shown as errors. */
  isTouched: boolean
}

export type DraftField = 'portId' | 'arrival' | 'departure'
export type RowErrors = Partial<Record<DraftField, string>>

let nextKey = 0
const newKey = () => `row-${++nextKey}`

export function emptyRow(): DraftRow {
  return { key: newKey(), portId: '', arrival: '', departure: '', isNew: true, isTouched: false }
}

export function rowsFromSegments(segments: readonly Segment[]): DraftRow[] {
  return segments.map((s) => ({
    key: newKey(),
    portId: String(s.portId),
    arrival: s.arrivalDateTime ?? '',
    departure: s.departureDateTime ?? '',
    isNew: false,
    isTouched: false,
  }))
}

/** The first port call has no arrival and the last no departure (W2): clear what no longer applies. */
export function fixEnds(rows: DraftRow[]): DraftRow[] {
  const last = rows.length - 1
  return rows.map((r, i) => ({
    ...r,
    arrival: i === 0 ? '' : r.arrival,
    departure: i === last && rows.length > 1 ? '' : r.departure,
  }))
}

export function moveRow(rows: DraftRow[], index: number, by: -1 | 1): DraftRow[] {
  const to = index + by
  if (to < 0 || to >= rows.length) return rows
  const next = [...rows]
  const [row] = next.splice(index, 1)
  next.splice(to, 0, { ...row, isTouched: true })
  return fixEnds(next)
}

/** Draft rows in the shape the shared rule functions take. A missing port is 0 (never a real id). */
function asSegments(rows: readonly DraftRow[]) {
  return rows.map((r, i) => ({
    SEGMENT_SEQUENCE: i + 1,
    PORT_ID: Number(r.portId) || 0,
    ARRIVAL_DATETIME: r.arrival ? normDateTime(r.arrival) : null,
    DEPARTURE_DATETIME: r.departure ? normDateTime(r.departure) : null,
  }))
}

const FIELD: Record<SegmentProblem['field'], DraftField | null> = {
  port: 'portId',
  arrival: 'arrival',
  departure: 'departure',
  segments: null,
}

const MISSING = new Set<string>(['SEG_MISSING_ARRIVAL', 'SEG_MISSING_DEPARTURE'])

export interface DraftCheck {
  /** Errors to show under each cell, by row key. Missing values show only on touched rows. */
  cellErrors: Record<string, RowErrors>
  isValid: boolean
  /** Why Save is disabled, or null when the draft can be saved. */
  blockReason: string | null
}

/** Inline checks (W2) through the shared `validateSegments`, plus "choose a port". */
export function checkDraft(rows: readonly DraftRow[]): DraftCheck {
  const cellErrors: Record<string, RowErrors> = {}
  let hidden = 0
  let shown = 0
  const put = (row: DraftRow, field: DraftField, message: string, isMissing: boolean) => {
    if (isMissing && !row.isTouched) {
      hidden++
      return
    }
    const errs = (cellErrors[row.key] ??= {})
    if (!errs[field]) errs[field] = message
    shown++
  }

  rows.forEach((r) => {
    if (!r.portId) put(r, 'portId', 'Choose a port', true)
  })
  const problems = validateSegments(asSegments(rows))
  for (const p of problems) {
    const field = p.index == null ? null : FIELD[p.field]
    if (field == null || p.index == null) continue
    // A missing port is reported above; don't also call it "the same port twice".
    if (p.rule === 'SEG_SAME_PORT_TWICE' && !rows[p.index].portId) continue
    put(rows[p.index], field, ruleMessage(p.rule, {}), MISSING.has(p.rule))
  }

  const tooFew = problems.some((p) => p.rule === 'SEG_MIN_TWO')
  const isValid = !tooFew && hidden === 0 && shown === 0
  const blockReason = tooFew
    ? ruleMessage('SEG_MIN_TWO', {})
    : shown > 0
      ? 'Fix the port calls marked below'
      : hidden > 0
        ? 'Choose a port and enter the times for every port call'
        : null
  return { cellErrors, isValid, blockReason }
}

/** Live derived header (W2) through the shared `tripSummary`. */
export function draftSummary(rows: readonly DraftRow[]) {
  return tripSummary(asSegments(rows))
}

export function toSegmentInputs(rows: readonly DraftRow[]): SegmentInput[] {
  return asSegments(rows).map((s) => ({
    portId: s.PORT_ID,
    arrivalDateTime: s.ARRIVAL_DATETIME,
    departureDateTime: s.DEPARTURE_DATETIME,
  }))
}

/** `10 h`, `10 h 30 min`, or null when either time is missing or out of order. */
export function timeInPort(arrival: string, departure: string): string | null {
  if (!arrival || !departure) return null
  const minutes = (v: string) => {
    const [d, t] = normDateTime(v).split('T')
    const [y, mo, da] = d.split('-').map(Number)
    const [h, mi] = t.split(':').map(Number)
    return Date.UTC(y, mo - 1, da, h, mi) / 60_000
  }
  const total = minutes(departure) - minutes(arrival)
  if (total <= 0) return null
  const h = Math.floor(total / 60)
  const m = total % 60
  return m ? `${h} h ${m} min` : `${h} h`
}
