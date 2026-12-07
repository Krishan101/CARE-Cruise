import { findOverlappingTrip, ruleMessage, RULES, tripSummary } from '@care/shared/rules'
import { notFound, ruleViolation, validationError } from '../../core/errors.ts'
import type { Handlers } from '../../core/handler.ts'
import type { MockStore } from '../../data/mock/store.ts'
import { detail, listItem, nowShipLocal, segmentsOf } from './read.ts'

function tripOrThrow(store: MockStore, tripId: number) {
  const trip = store.tables.AK_TRIP.find((t) => t.TRIP_ID === tripId)
  if (!trip) throw notFound('Trip not found')
  return trip
}

/** S5: trips and itineraries. Reads for all staff; writes for ADMIN and TRIPS_AND_BOOKINGS. */
export const handlers: Handlers = {
  'trips.list': ({ data }) => {
    const store = data.db.store
    const now = nowShipLocal()
    return store.tables.AK_TRIP.map((t) => listItem(store, t, now)).sort((a, b) =>
      (a.summary?.startDateTime ?? '9999').localeCompare(b.summary?.startDateTime ?? '9999'),
    )
  },

  'trips.get': ({ params, data }) => detail(data.db.store, tripOrThrow(data.db.store, params.tripId), nowShipLocal()),

  /** Creating a trip locks its ship's structure (R5); the itinerary is added next. */
  'trips.create': ({ body, data, res }) =>
    data.db.transaction(() => {
      const store = data.db.store
      if (!store.tables.AK_SHIP.some((s) => s.SHIP_ID === body.shipId)) throw validationError('Ship not found.', 'shipId')
      const trip = { TRIP_ID: store.nextId('AK_TRIP'), SHIP_ID: body.shipId, TRIP_NAME: body.tripName }
      store.tables.AK_TRIP.push(trip)
      res.status(201)
      return detail(store, trip, nowShipLocal())
    }),

  'trips.update': ({ params, body, data }) =>
    data.db.transaction(() => {
      const store = data.db.store
      const trip = tripOrThrow(store, params.tripId)
      trip.TRIP_NAME = body.tripName
      return detail(store, trip, nowShipLocal())
    }),

  /** Replaces the ordered itinerary in one go; R3 blocks an overlap with another trip on the same ship. */
  'trips.replaceSegments': ({ params, body, data }) =>
    data.db.transaction(() => {
      const store = data.db.store
      const t = store.tables
      const trip = tripOrThrow(store, params.tripId)
      body.segments.forEach((s, i) => {
        if (!t.AK_PORT.some((p) => p.PORT_ID === s.portId)) throw validationError('Port not found.', `segments.${i}.portId`)
      })
      const rows = body.segments.map((s, i) => ({
        TRIP_ID: trip.TRIP_ID,
        SEGMENT_SEQUENCE: i + 1,
        PORT_ID: s.portId,
        ARRIVAL_DATETIME: s.arrivalDateTime,
        DEPARTURE_DATETIME: s.departureDateTime,
      }))
      const mine = tripSummary(rows)
      const others = t.AK_TRIP.filter((o) => o.SHIP_ID === trip.SHIP_ID && o.TRIP_ID !== trip.TRIP_ID).flatMap((o) => {
        const s = tripSummary(segmentsOf(store, o.TRIP_ID))
        return s.startDateTime && s.endDateTime ? [{ trip: o, startDateTime: s.startDateTime, endDateTime: s.endDateTime }] : []
      })
      const clash = findOverlappingTrip({ startDateTime: mine.startDateTime!, endDateTime: mine.endDateTime! }, others)
      if (clash) {
        throw ruleViolation(
          RULES.R3_TRIP_OVERLAP,
          ruleMessage(RULES.R3_TRIP_OVERLAP, {
            tripName: clash.trip.TRIP_NAME,
            startDate: clash.startDateTime.slice(0, 10),
            endDate: clash.endDateTime.slice(0, 10),
            shipName: t.AK_SHIP.find((s) => s.SHIP_ID === trip.SHIP_ID)?.SHIP_NAME ?? '',
          }),
          'segments',
        )
      }
      t.AK_TRIP_SEGMENT = [...t.AK_TRIP_SEGMENT.filter((s) => s.TRIP_ID !== trip.TRIP_ID), ...rows]
      return detail(store, trip, nowShipLocal())
    }),
}
