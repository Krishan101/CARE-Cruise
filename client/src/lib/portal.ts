import { useQuery } from '@tanstack/react-query'
import type { PortalTripListItem } from '@care/shared/api'
import { api } from './api.ts'

/** `GET /api/portal/trips` (S13); 501 until then, and the top bar copes without it. */
export function usePortalTrips() {
  return useQuery({ queryKey: ['portal', 'trips'], queryFn: () => api<PortalTripListItem[]>('GET', '/api/portal/trips') })
}
