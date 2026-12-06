import type { Trip, TripSegment } from '@care/shared/schema'
import type { TripSummary } from '@care/shared/rules'
import type { Db } from './db.ts'
import { mockTripRepository } from './mock/trips.ts'

/** A trip with its ordered segments and the derived summary (start/end, nights). */
export type TripWithSegments = { trip: Trip; segments: TripSegment[]; summary: TripSummary }

/** Read access most slices need (trip dates drive ages, nights drive prices). */
export interface TripRepository {
  get(tripId: number): Promise<TripWithSegments | null>
}

export function tripRepository(db: Db): TripRepository {
  switch (db.kind) {
    case 'mock':
      return mockTripRepository(db.store)
  }
}
