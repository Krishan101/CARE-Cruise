import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { LoginBody, Me, Role } from '@care/shared/api'
import { api, isApiError } from './api.ts'

export const ME_KEY = ['auth', 'me'] as const

/**
 * The signed-in account, or `null` when there is no session (401).
 * Usage: `const { data: me, isPending } = useMe()`
 */
export function useMe() {
  return useQuery({
    queryKey: ME_KEY,
    queryFn: async (): Promise<Me | null> => {
      try {
        return await api<Me>('GET', '/api/auth/me')
      } catch (e) {
        if (isApiError(e) && e.status === 401) return null
        throw e
      }
    },
    staleTime: 60_000,
  })
}

/** Sign in; on success the `me` cache holds the new account. */
export function useLogin() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: LoginBody) => api<Me>('POST', '/api/auth/login', body),
    onSuccess: (me) => {
      qc.clear()
      qc.setQueryData(ME_KEY, me)
    },
  })
}

/** Sign out and drop every cached query. */
export function useLogout() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api<{ ok: true }>('POST', '/api/auth/logout'),
    onSettled: () => {
      qc.clear()
      qc.setQueryData(ME_KEY, null)
    },
  })
}

export const STAFF_ROLES: readonly Role[] = ['ADMIN', 'TRIPS_AND_BOOKINGS', 'BOOKINGS_ONLY']

export function isStaff(role: Role): boolean {
  return STAFF_ROLES.includes(role)
}

/** Where an account lands after sign-in or on `/`. */
export function homePath(me: Me): string {
  if (me.mustChangePassword) return '/change-password'
  return me.role === 'PASSENGER' ? '/portal' : '/'
}

/** Label for a role, as shown under the user's name (sentence case). */
export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: 'Admin',
  TRIPS_AND_BOOKINGS: 'Trips and bookings',
  BOOKINGS_ONLY: 'Bookings only',
  PASSENGER: 'Passenger',
}
