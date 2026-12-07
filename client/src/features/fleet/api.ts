import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  Cabin,
  CreateShipBody,
  CreateShipResponse,
  Entertainment,
  EntertainmentUnit,
  Restaurant,
  RowError,
  SaveCabinsBody,
  SaveEntertainmentUnitsBody,
  SaveRestaurantsBody,
  Ship,
  StateroomType,
} from '@care/shared/api'
import { api } from '../../lib/api.ts'

export const SHIPS_KEY = ['ships'] as const
const shipKey = (shipId: number) => ['ships', shipId] as const
const cabinsKey = (shipId: number) => ['ships', shipId, 'cabins'] as const
const unitsKey = (shipId: number) => ['ships', shipId, 'entertainment-units'] as const
const restaurantsKey = (shipId: number) => ['ships', shipId, 'restaurants'] as const

export function useShips() {
  return useQuery({ queryKey: SHIPS_KEY, queryFn: () => api<Ship[]>('GET', '/api/ships') })
}

export function useShip(shipId: number) {
  return useQuery({ queryKey: shipKey(shipId), queryFn: () => api<Ship>('GET', `/api/ships/${shipId}`) })
}

export function useCabins(shipId: number) {
  return useQuery({ queryKey: cabinsKey(shipId), queryFn: () => api<Cabin[]>('GET', `/api/ships/${shipId}/cabins`) })
}

export function useEntertainmentUnits(shipId: number) {
  return useQuery({
    queryKey: unitsKey(shipId),
    queryFn: () => api<EntertainmentUnit[]>('GET', `/api/ships/${shipId}/entertainment-units`),
  })
}

export function useRestaurants(shipId: number) {
  return useQuery({
    queryKey: restaurantsKey(shipId),
    queryFn: () => api<Restaurant[]>('GET', `/api/ships/${shipId}/restaurants`),
  })
}

/** Catalog names for the pickers (S3). Until S3 lands these answer 501 and the pickers fall back to names already on the ship. */
export function useStateroomTypes() {
  return useQuery({ queryKey: ['stateroom-types'], queryFn: () => api<StateroomType[]>('GET', '/api/stateroom-types') })
}

export function useEntertainmentCatalog() {
  return useQuery({ queryKey: ['entertainment'], queryFn: () => api<Entertainment[]>('GET', '/api/entertainment') })
}

export function useCreateShip() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateShipBody) => api<CreateShipResponse>('POST', '/api/ships', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: SHIPS_KEY, exact: true }),
  })
}

/** Batch save for one tab. On success the saved rows replace the cache, and the ship's counts refresh. */
function useBatchSave<Body, Row>(shipId: number, path: string, key: readonly unknown[]) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Body) =>
      api<{ saved: true; rows: Row[] } | { saved: false; rowErrors: RowError[] }>('POST', `/api/ships/${shipId}/${path}/batch`, body),
    onSuccess: (res) => {
      if (!res.saved) return
      qc.setQueryData(key, res.rows)
      void qc.invalidateQueries({ queryKey: SHIPS_KEY, exact: true })
      void qc.invalidateQueries({ queryKey: shipKey(shipId), exact: true })
    },
    onError: () => {
      // A trip may have locked the ship meanwhile (R5): refresh its lock state.
      void qc.invalidateQueries({ queryKey: shipKey(shipId), exact: true })
    },
  })
}

export const useSaveCabins = (shipId: number) =>
  useBatchSave<SaveCabinsBody, Cabin>(shipId, 'cabins', cabinsKey(shipId))
export const useSaveEntertainmentUnits = (shipId: number) =>
  useBatchSave<SaveEntertainmentUnitsBody, EntertainmentUnit>(shipId, 'entertainment-units', unitsKey(shipId))
export const useSaveRestaurants = (shipId: number) =>
  useBatchSave<SaveRestaurantsBody, Restaurant>(shipId, 'restaurants', restaurantsKey(shipId))
