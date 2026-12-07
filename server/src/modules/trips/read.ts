import { tripSummary } from '@care/shared/rules'
import type { Segment, TripDetail, TripListItem, TripStatus, TripSummary } from '@care/shared/api'
import type { Trip, TripSegment } from '@care/shared/schema'
import type { MockStore } from '../../data/mock/store.ts'

/** Server's current ship-local time, `YYYY-MM-DDTHH:MM:SS` (no timezone, like the stored datetimes). */
export function nowShipLocal(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}T${p(now.getHours())}:${p(now.getMinutes())}:${p(now.getSeconds())}`
}

export function tripStatus(start: string, end: string, now: string): TripStatus {
  if (now < start) return 'UPCOMING'
  if (now > end) return 'COMPLETED'
  return 'SAILING'
}

export function segmentsOf(store: MockStore, tripId: number): TripSegment[] {
  return store.tables.AK_TRIP_SEGMENT.filter((s) => s.TRIP_ID === tripId).sort(
    (a, b) => a.SEGMENT_SEQUENCE - b.SEGMENT_SEQUENCE,
  )
}

/** The derived summary in API shape, or null while the itinerary is incomplete. */
export function summaryOf(store: MockStore, segments: TripSegment[], now: string): TripSummary | null {
  const s = tripSummary(segments, store.tables.AK_PORT)
  if (s.startPortId == null || s.endPortId == null || !s.startDateTime || !s.endDateTime || s.nights == null) return null
  return {
    startPortId: s.startPortId,
    startPortName: s.startPortName ?? '',
    endPortId: s.endPortId,
    endPortName: s.endPortName ?? '',
    startDateTime: s.startDateTime,
    endDateTime: s.endDateTime,
    nights: s.nights,
    status: tripStatus(s.startDateTime, s.endDateTime, now),
  }
}

export function listItem(store: MockStore, trip: Trip, now: string): TripListItem {
  const t = store.tables
  return {
    tripId: trip.TRIP_ID,
    tripName: trip.TRIP_NAME,
    shipId: trip.SHIP_ID,
    shipName: t.AK_SHIP.find((s) => s.SHIP_ID === trip.SHIP_ID)?.SHIP_NAME ?? '',
    summary: summaryOf(store, segmentsOf(store, trip.TRIP_ID), now),
    groupCount: t.AK_GUEST_GROUP.filter((g) => g.TRIP_ID === trip.TRIP_ID).length,
    cabinsBooked: t.AK_STATEROOM_BOOKING.filter((b) => b.TRIP_ID === trip.TRIP_ID).length,
    cabinsOffered: t.AK_TRIP_STATEROOM.filter((r) => r.TRIP_ID === trip.TRIP_ID).length,
  }
}

export function detail(store: MockStore, trip: Trip, now: string): TripDetail {
  const ports = store.tables.AK_PORT
  const segments: Segment[] = segmentsOf(store, trip.TRIP_ID).map((s) => ({
    segmentSequence: s.SEGMENT_SEQUENCE,
    portId: s.PORT_ID,
    portName: ports.find((p) => p.PORT_ID === s.PORT_ID)?.PORT_NAME ?? '',
    arrivalDateTime: s.ARRIVAL_DATETIME,
    departureDateTime: s.DEPARTURE_DATETIME,
  }))
  return { ...listItem(store, trip, now), segments }
}
