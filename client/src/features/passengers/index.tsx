import { useParams } from 'react-router-dom'
import { StaffPlaceholder } from '../../app/Placeholder.tsx'

/** `/passengers` (all staff). Placeholder until S7. */
export function PassengersPage() {
  return <StaffPlaceholder title="Passengers" slice="S7" what="Find a passenger by email or phone, or create a new one." />
}

/** `/passengers/:passengerId` (all staff). Placeholder until S7. */
export function PassengerPage() {
  const { passengerId } = useParams()
  return (
    <StaffPlaceholder
      title={`Passenger ${passengerId}`}
      feature="The passenger page"
      slice="S7"
      what="Profile, age, trip and group history, and portal account status."
      breadcrumbs={[{ label: 'Passengers', href: '/passengers' }, { label: `Passenger ${passengerId}` }]}
    />
  )
}
