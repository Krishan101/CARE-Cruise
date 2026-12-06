import { useParams } from 'react-router-dom'

/** Trip id from the URL, or null. */
export function useTripIdParam(): number | null {
  const { tripId } = useParams()
  const n = Number(tripId)
  return tripId && Number.isInteger(n) && n > 0 ? n : null
}
