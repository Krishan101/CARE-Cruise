import { Navigate } from 'react-router-dom'
import { PortalPlaceholder } from '../../app/Placeholder.tsx'
import { usePortalTrips } from '../../lib/portal.ts'

/** `/portal`: one trip → redirect to it; several → a short list. Until S13 the list is unavailable. */
export function PortalHomePage() {
  const trips = usePortalTrips()
  if (trips.isPending) return null
  if (trips.data && trips.data.length === 1) return <Navigate to={`/portal/trips/${trips.data[0].tripId}`} replace />
  return <PortalPlaceholder title="Your trips" what="Your upcoming and past trips, to choose from." />
}

/** `/portal/trips/:tripId`: trip overview with the boarding card. */
export function PortalTripPage() {
  return <PortalPlaceholder title="Your trip" what="Ship, dates, route, your cabin and cabin-mates, your group and its balance." />
}

export function PortalItineraryPage() {
  return <PortalPlaceholder title="Itinerary" what="Port calls with arrival and departure times." />
}

export function PortalDiningPage() {
  return <PortalPlaceholder title="Dining & bars" what="Your packages, and which of the ship's restaurants they include." />
}

export function PortalActivitiesPage() {
  return <PortalPlaceholder title="Activities" what="Reservations you are a guest on, with date, time and fee." />
}

export function PortalStatementPage() {
  return <PortalPlaceholder title="Statement" what="Your group's charges, payments and balance." />
}

/** `/portal/account`: contact details and password. */
export function PortalAccountPage() {
  return <PortalPlaceholder title="Account" what="Your contact details and password." />
}

