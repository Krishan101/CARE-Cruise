import type { Me } from '@care/shared/api'
import { useMe } from '../lib/auth.ts'

/** The signed-in account. Only call below RequireAuth. */
export function useSessionUser(): Me {
  const { data } = useMe()
  if (!data) throw new Error('useSessionUser called outside RequireAuth')
  return data
}
