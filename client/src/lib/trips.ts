import { useQuery } from '@tanstack/react-query'
import type { TripListItem } from '@care/shared/api'
import { api } from './api.ts'

export const TRIPS_KEY = ['trips'] as const

/** `GET /api/trips` (S5). Returns 501 until S5 lands; callers show an inline state. */
export function useTrips(enabled = true) {
  return useQuery({
    queryKey: TRIPS_KEY,
    queryFn: () => api<TripListItem[]>('GET', '/api/trips'),
    enabled,
  })
}

const LAST_TRIP_KEY = 'care.lastTripId'

export function getLastTripId(): number | null {
  const v = Number(localStorage.getItem(LAST_TRIP_KEY))
  return Number.isInteger(v) && v > 0 ? v : null
}

export function setLastTripId(id: number): void {
  localStorage.setItem(LAST_TRIP_KEY, String(id))
}

/**
 * Switcher order (DESIGN.md §Screens): sailing and upcoming trips first, by
 * start date; completed and not-yet-planned trips after.
 */
export function sortTrips(trips: readonly TripListItem[]): TripListItem[] {
  const rank = (t: TripListItem) => (t.summary == null ? 2 : t.summary.status === 'COMPLETED' ? 1 : 0)
  const start = (t: TripListItem) => t.summary?.startDateTime ?? ''
  return [...trips].sort((a, b) => rank(a) - rank(b) || start(a).localeCompare(start(b)))
}

/** Staff home target: last-used trip, else the next trip that starts on or after today. */
export function pickHomeTrip(trips: readonly TripListItem[] | undefined): number | null {
  const last = getLastTripId()
  if (last != null && (trips == null || trips.some((t) => t.tripId === last))) return last
  if (!trips) return null
  const next = sortTrips(trips).find((t) => t.summary?.status === 'UPCOMING')
  return next?.tripId ?? null
}
