import { useEffect, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  CreatePassengerBody,
  PassengerDetail,
  PassengerSearchQuery,
  PassengerSearchResult,
  PortalAccount,
  UpdatePassengerBody,
} from '@care/shared/api'
import { EMAIL_PATTERN } from '@care/shared/schema'
import { api } from '../../lib/api.ts'

export const PASSENGERS_KEY = ['passengers'] as const
const detailKey = (id: number) => [...PASSENGERS_KEY, 'detail', id] as const

/**
 * What the directory search box means: text with `@` is an exact email, text with
 * digits is an exact phone, anything else filters by name (DESIGN.md §Screens).
 */
export function toSearchQuery(term: string): PassengerSearchQuery | null {
  const v = term.trim()
  if (!v) return null
  if (v.includes('@')) return { email: v }
  if (/\d/.test(v)) return { phone: v }
  return { q: v }
}

function searchPath(q: PassengerSearchQuery): string {
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(q)) if (v !== undefined) params.set(k, String(v))
  return `/api/passengers?${params.toString()}`
}

/** The value after `ms` without changes (search as you type without a request per key). */
export function useDebounced<T>(value: T, ms = 250): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return settled
}

/** `GET /api/passengers`. Disabled while `query` is null. */
export function usePassengerSearch(query: PassengerSearchQuery | null) {
  return useQuery({
    queryKey: [...PASSENGERS_KEY, 'search', query],
    queryFn: () => api<PassengerSearchResult[]>('GET', searchPath(query!)),
    enabled: query !== null,
    placeholderData: keepPreviousData,
  })
}

/**
 * Dedupe mirror for the form: another passenger who already has this exact email or
 * phone. The server enforces the same check on save (CONFLICT with `existingId`).
 */
export function useDuplicate(field: 'email' | 'phone', value: string, selfId?: number) {
  const v = useDebounced(value.trim())
  const isComplete = field === 'email' ? EMAIL_PATTERN.test(v) : v.replace(/\D/g, '').length >= 7
  const { data } = usePassengerSearch(isComplete ? { [field]: v } : null)
  if (!isComplete || v !== value.trim()) return null
  return data?.find((p) => p.passengerId !== selfId) ?? null
}

/** `GET /api/passengers/:passengerId`. */
export function usePassenger(passengerId: number) {
  return useQuery({
    queryKey: detailKey(passengerId),
    queryFn: () => api<PassengerDetail>('GET', `/api/passengers/${passengerId}`),
  })
}

export function useCreatePassenger() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreatePassengerBody) => api<PassengerDetail>('POST', '/api/passengers', body),
    onSuccess: (p) => {
      void qc.invalidateQueries({ queryKey: PASSENGERS_KEY })
      qc.setQueryData(detailKey(p.passengerId), p)
    },
  })
}

export function useUpdatePassenger(passengerId: number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: UpdatePassengerBody) => api<PassengerDetail>('PATCH', `/api/passengers/${passengerId}`, body),
    onSuccess: (p) => {
      void qc.invalidateQueries({ queryKey: PASSENGERS_KEY })
      qc.setQueryData(detailKey(p.passengerId), p)
    },
  })
}

function useAccountMutation<V>(passengerId: number, fn: (v: V) => Promise<PortalAccount>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (portalAccount) => {
      qc.setQueryData<PassengerDetail>(detailKey(passengerId), (p) => (p ? { ...p, portalAccount } : p))
      void qc.invalidateQueries({ queryKey: detailKey(passengerId) })
    },
  })
}

/** `POST /api/passengers/:passengerId/account`: username = email, password from DOB, forced reset. */
export function useCreatePortalAccount(passengerId: number) {
  return useAccountMutation(passengerId, () => api<PortalAccount>('POST', `/api/passengers/${passengerId}/account`))
}

/** `PATCH /api/passengers/:passengerId/account`. */
export function useSetPortalAccountActive(passengerId: number) {
  return useAccountMutation(passengerId, (isActive: boolean) =>
    api<PortalAccount>('PATCH', `/api/passengers/${passengerId}/account`, { isActive }),
  )
}
