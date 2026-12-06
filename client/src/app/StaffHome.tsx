import { Navigate, useParams } from 'react-router-dom'
import type { ReactNode } from 'react'
import { getLastTripId, pickHomeTrip, useTrips } from '../lib/trips.ts'
import { useSessionUser } from './session.ts'

/**
 * `/`: passengers go to `/portal`. Staff go to `/trips/:tripId/groups` for the
 * last-used trip, else the next trip starting on or after today, else `/trips`
 * (also when the trip list is unavailable, e.g. 501 before S5).
 */
export function HomeRedirect() {
  const me = useSessionUser()
  if (me.role === 'PASSENGER') return <Navigate to="/portal" replace />
  return <StaffHome />
}

function StaffHome() {
  const last = getLastTripId()
  const trips = useTrips(last == null)
  if (last != null) return <Navigate to={`/trips/${last}/groups`} replace />
  if (trips.isPending) return null
  const id = pickHomeTrip(trips.data)
  return <Navigate to={id != null ? `/trips/${id}/groups` : '/trips'} replace />
}

/** Renders its children only when every listed URL param is a positive integer; otherwise `/404`. */
export function RequireIdParams({ names, children }: { names: string[]; children: ReactNode }) {
  const params = useParams()
  const ok = names.every((n) => {
    const v = Number(params[n])
    return Number.isInteger(v) && v > 0
  })
  return ok ? children : <Navigate to="/404" replace />
}
