import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CreateStaffAccountBody, StaffAccount, UpdateStaffAccountBody } from '@care/shared/api'
import { api } from '../../lib/api.ts'

export const STAFF_ACCOUNTS_KEY = ['staff-accounts'] as const

/** `GET /api/staff-accounts` (ADMIN). */
export function useStaffAccounts() {
  return useQuery({
    queryKey: STAFF_ACCOUNTS_KEY,
    queryFn: () => api<StaffAccount[]>('GET', '/api/staff-accounts'),
  })
}

/** `POST /api/staff-accounts`: account + staff row in one transaction, forced reset on first sign-in. */
export function useCreateStaffAccount() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateStaffAccountBody) => api<StaffAccount>('POST', '/api/staff-accounts', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: STAFF_ACCOUNTS_KEY }),
  })
}

/** `PATCH /api/staff-accounts/:accountId`: access level and/or active. */
export function useUpdateStaffAccount() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ accountId, ...body }: UpdateStaffAccountBody & { accountId: number }) =>
      api<StaffAccount>('PATCH', `/api/staff-accounts/${accountId}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: STAFF_ACCOUNTS_KEY }),
  })
}
