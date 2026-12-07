import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CreateTripBody, Port, SegmentInput, Ship, TripDetail } from '@care/shared/api'
import { api } from '../../lib/api.ts'
import { TRIPS_KEY } from '../../lib/trips.ts'

const tripKey = (tripId: number) => [...TRIPS_KEY, tripId] as const

/** `GET /api/trips/:tripId` (S5). */
export function useTrip(tripId: number) {
  return useQuery({ queryKey: tripKey(tripId), queryFn: () => api<TripDetail>('GET', `/api/trips/${tripId}`) })
}

/** `GET /api/ports` (S3; answers 501 until S3 lands). */
export function usePorts(enabled: boolean) {
  return useQuery({ queryKey: ['ports'], queryFn: () => api<Port[]>('GET', '/api/ports'), enabled })
}

/** `GET /api/ships` (S4; answers 501 until S4 lands). */
export function useShips(enabled: boolean) {
  return useQuery({ queryKey: ['ships'], queryFn: () => api<Ship[]>('GET', '/api/ships'), enabled })
}

/** `POST /api/trips`. Invalidates the list (switcher, trips page) and ships (now locked). */
export function useCreateTrip() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateTripBody) => api<TripDetail>('POST', '/api/trips', body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: TRIPS_KEY })
      void qc.invalidateQueries({ queryKey: ['ships'] })
    },
  })
}

/** `PUT /api/trips/:tripId/segments`. Invalidates every trips query (list summaries change too). */
export function useSaveSegments(tripId: number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (segments: SegmentInput[]) => api<TripDetail>('PUT', `/api/trips/${tripId}/segments`, { segments }),
    onSuccess: (trip) => {
      qc.setQueryData(tripKey(tripId), trip)
      void qc.invalidateQueries({ queryKey: TRIPS_KEY })
    },
  })
}
