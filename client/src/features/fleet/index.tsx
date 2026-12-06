import { useParams } from 'react-router-dom'
import { StaffPlaceholder } from '../../app/Placeholder.tsx'

/** `/fleet` (ADMIN). Placeholder until S4. */
export function FleetPage() {
  return <StaffPlaceholder title="Fleet" slice="S4" what="A table of ships with cabins, venues, entertainment units, trips and lock state, and New ship." />
}

/** `/fleet/:shipId` (ADMIN). Placeholder until S4. */
export function ShipPage() {
  const { shipId } = useParams()
  return (
    <StaffPlaceholder
      title={`Ship ${shipId}`}
      feature="The ship page"
      slice="S4"
      what="Cabins, entertainment units and restaurants for this ship, read-only once a trip locks it."
      breadcrumbs={[{ label: 'Fleet', href: '/fleet' }, { label: `Ship ${shipId}` }]}
    />
  )
}
