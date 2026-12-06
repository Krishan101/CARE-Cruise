import { describe, expect, it } from 'vitest'
import type { TripSegment } from '../schema/index.ts'
import { findOverlappingTrip, tripStartDate, tripSummary, tripsOverlap, validateSegments } from './trip.ts'

type Seg = Omit<TripSegment, 'TRIP_ID'>
const seg = (SEGMENT_SEQUENCE: number, PORT_ID: number, ARRIVAL_DATETIME: string | null, DEPARTURE_DATETIME: string | null): Seg => ({
  SEGMENT_SEQUENCE,
  PORT_ID,
  ARRIVAL_DATETIME,
  DEPARTURE_DATETIME,
})

// W2 example: Barcelona → Civitavecchia, 12–19 Apr 2026
const med: Seg[] = [
  seg(5, 5, '2026-04-19T06:00:00', null),
  seg(1, 1, null, '2026-04-12T17:00:00'),
  seg(3, 3, '2026-04-14T08:00:00', '2026-04-14T19:00:00'),
  seg(2, 2, '2026-04-13T08:00:00', '2026-04-13T18:00:00'),
  seg(4, 4, '2026-04-16T07:00:00', '2026-04-16T18:00:00'),
]

describe('tripSummary', () => {
  it('derives ports, datetimes and nights from unsorted segments', () => {
    const ports = [
      { PORT_ID: 1, PORT_NAME: 'Barcelona' },
      { PORT_ID: 5, PORT_NAME: 'Civitavecchia' },
    ]
    expect(tripSummary(med, ports)).toEqual({
      startPortId: 1,
      endPortId: 5,
      startPortName: 'Barcelona',
      endPortName: 'Civitavecchia',
      startDateTime: '2026-04-12T17:00:00',
      endDateTime: '2026-04-19T06:00:00',
      nights: 7,
    })
    expect(tripStartDate(tripSummary(med))).toBe('2026-04-12')
  })
  it('counts nights across a month end by calendar date', () => {
    const s = tripSummary([seg(1, 1, null, '2026-01-28T23:00:00'), seg(2, 2, '2026-02-04T01:00:00', null)])
    expect(s.nights).toBe(7)
  })
  it('returns nulls with fewer than 2 segments', () => {
    expect(tripSummary([seg(1, 1, null, '2026-04-12T17:00:00')])).toEqual({
      startPortId: null,
      endPortId: null,
      startDateTime: null,
      endDateTime: null,
      nights: null,
    })
  })
})

describe('validateSegments', () => {
  it('accepts a valid itinerary', () => {
    expect(validateSegments(med)).toEqual([])
  })
  it('SEG_MIN_TWO', () => {
    expect(validateSegments([seg(1, 1, null, '2026-04-12T17:00:00')])).toEqual([
      { index: null, field: 'segments', rule: 'SEG_MIN_TWO' },
    ])
  })
  it('SEG_FIRST_HAS_ARRIVAL', () => {
    const r = validateSegments([seg(1, 1, '2026-04-12T08:00:00', '2026-04-12T17:00:00'), seg(2, 2, '2026-04-13T08:00:00', null)])
    expect(r).toEqual([{ index: 0, field: 'arrival', rule: 'SEG_FIRST_HAS_ARRIVAL' }])
  })
  it('SEG_LAST_HAS_DEPARTURE', () => {
    const r = validateSegments([seg(1, 1, null, '2026-04-12T17:00:00'), seg(2, 2, '2026-04-13T08:00:00', '2026-04-13T18:00:00')])
    expect(r).toEqual([{ index: 1, field: 'departure', rule: 'SEG_LAST_HAS_DEPARTURE' }])
  })
  it('SEG_MISSING_ARRIVAL and SEG_MISSING_DEPARTURE on a middle row', () => {
    const r = validateSegments([seg(1, 1, null, '2026-04-12T17:00:00'), seg(2, 2, null, null), seg(3, 3, '2026-04-15T08:00:00', null)])
    expect(r).toEqual([
      { index: 1, field: 'arrival', rule: 'SEG_MISSING_ARRIVAL' },
      { index: 1, field: 'departure', rule: 'SEG_MISSING_DEPARTURE' },
    ])
  })
  it('SEG_DEPARTURE_NOT_AFTER_ARRIVAL', () => {
    const r = validateSegments([
      seg(1, 1, null, '2026-04-12T17:00:00'),
      seg(2, 2, '2026-04-13T18:00:00', '2026-04-13T08:00:00'),
      seg(3, 3, '2026-04-15T08:00:00', null),
    ])
    expect(r).toEqual([{ index: 1, field: 'departure', rule: 'SEG_DEPARTURE_NOT_AFTER_ARRIVAL' }])
  })
  it('SEG_ARRIVAL_NOT_AFTER_PREVIOUS', () => {
    const r = validateSegments([seg(1, 1, null, '2026-04-12T17:00:00'), seg(2, 2, '2026-04-12T17:00:00', null)])
    expect(r).toEqual([{ index: 1, field: 'arrival', rule: 'SEG_ARRIVAL_NOT_AFTER_PREVIOUS' }])
  })
  it('SEG_SAME_PORT_TWICE', () => {
    const r = validateSegments([seg(1, 1, null, '2026-04-12T17:00:00'), seg(2, 1, '2026-04-13T08:00:00', null)])
    expect(r).toEqual([{ index: 1, field: 'port', rule: 'SEG_SAME_PORT_TWICE' }])
  })
  it('allows the same port again when not consecutive (round trip)', () => {
    const r = validateSegments([
      seg(1, 1, null, '2026-04-12T17:00:00'),
      seg(2, 2, '2026-04-13T08:00:00', '2026-04-13T18:00:00'),
      seg(3, 1, '2026-04-15T08:00:00', null),
    ])
    expect(r).toEqual([])
  })
})

describe('R3 trips overlap', () => {
  const med26 = { name: 'Mediterranean Spring 26', startDateTime: '2026-04-12T17:00:00', endDateTime: '2026-04-19T06:00:00' }
  it('allows a back-to-back same-day turnaround', () => {
    const next = { startDateTime: '2026-04-19T17:00:00', endDateTime: '2026-04-26T06:00:00' }
    expect(tripsOverlap(med26, next)).toBe(false)
    expect(tripsOverlap(next, med26)).toBe(false)
  })
  it('allows embarking at the exact disembark time', () => {
    expect(tripsOverlap(med26, { startDateTime: '2026-04-19T06:00:00', endDateTime: '2026-04-20T06:00:00' })).toBe(false)
  })
  it('blocks overlapping dates', () => {
    expect(tripsOverlap(med26, { startDateTime: '2026-04-18T17:00:00', endDateTime: '2026-04-25T06:00:00' })).toBe(true)
  })
  it('blocks a trip contained in another', () => {
    expect(tripsOverlap(med26, { startDateTime: '2026-04-14T00:00:00', endDateTime: '2026-04-15T00:00:00' })).toBe(true)
  })
  it('findOverlappingTrip returns the first conflict', () => {
    const aegean = { name: 'Aegean Highlights', startDateTime: '2026-04-18T17:00:00', endDateTime: '2026-04-25T06:00:00' }
    const later = { name: 'Later', startDateTime: '2026-05-01T17:00:00', endDateTime: '2026-05-08T06:00:00' }
    expect(findOverlappingTrip(med26, [later, aegean])).toBe(aegean)
    expect(findOverlappingTrip(med26, [later])).toBeUndefined()
  })
})
