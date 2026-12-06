import { tripSummary } from '@care/shared/rules'
import type { TripRepository } from '../trips.ts'
import type { MockStore } from './store.ts'

export function mockTripRepository(store: MockStore): TripRepository {
  return {
    async get(tripId) {
      const t = store.tables
      const trip = t.AK_TRIP.find((r) => r.TRIP_ID === tripId)
      if (!trip) return null
      const segments = t.AK_TRIP_SEGMENT.filter((s) => s.TRIP_ID === tripId)
        .sort((a, b) => a.SEGMENT_SEQUENCE - b.SEGMENT_SEQUENCE)
        .map((s) => ({ ...s }))
      return { trip: { ...trip }, segments, summary: tripSummary(segments, t.AK_PORT) }
    },
  }
}
