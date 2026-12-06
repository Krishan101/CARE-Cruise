import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { Role } from '@care/shared/api'
import { useMe } from '../lib/auth.ts'
import { useSessionUser } from './session.ts'
import { ErrorPage } from './StatusPages.tsx'

/**
 * Signed-in gate. No session → `/login` (remembering where you were going).
 * While `mustChangePassword`, every route except `/change-password` redirects there.
 */
export function RequireAuth() {
  const { data: me, isPending, error } = useMe()
  const location = useLocation()
  if (isPending) return null
  if (error) return <ErrorPage error={error} />
  if (!me) return <Navigate to="/login" replace state={{ from: location.pathname + location.search + location.hash }} />
  if (me.mustChangePassword && location.pathname !== '/change-password') return <Navigate to="/change-password" replace />
  return <Outlet />
}

/** Role gate inside RequireAuth. A role not listed goes to `/403`. */
export function RequireRole({ roles, children }: { roles: readonly Role[]; children?: ReactNode }) {
  const me = useSessionUser()
  if (!roles.includes(me.role)) return <Navigate to="/403" replace />
  return children ?? <Outlet />
}
