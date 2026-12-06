import { StaffPlaceholder } from '../../app/Placeholder.tsx'

/** `/trips/:tripId/manifest` (all staff, read-only). Placeholder until S9. */
export function ManifestPage() {
  return <StaffPlaceholder title="Manifest" slice="S9" what="Every priced cabin on this trip, who booked it, and its occupants against beds." />
}
