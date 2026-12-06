import { StaffPlaceholder } from '../../app/Placeholder.tsx'

/** `/trips` (all staff; A, TB edit). Placeholder until S5. */
export function TripsPage() {
  return <StaffPlaceholder title="Trips" slice="S5" what="Every trip across ships with dates, nights, groups and cabins booked, and New trip." />
}

/** `/trips/:tripId/itinerary` (A, TB; B read-only). Placeholder until S5. */
export function ItineraryPage() {
  return <StaffPlaceholder title="Itinerary" slice="S5" what="The ordered port calls for this trip, with the derived start, end and nights." />
}
