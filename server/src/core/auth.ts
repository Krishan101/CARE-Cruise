import type { RequestHandler } from 'express'
import type { Access, EndpointDef, Me, Role } from '@care/shared/api'
import type { AccountProfile, AccountRepository } from '../data/index.ts'
import { forbidden, unauthenticated } from './errors.ts'

/** The signed-in account as RBAC sees it. Same shape as `GET /api/auth/me`. */
export type CurrentUser = Me

declare module 'express-serve-static-core' {
  interface Request {
    /** Set by `loadUser`: null when nobody is signed in (or the account can't be used). */
    user: CurrentUser | null
    /** Why `user` is null despite a session, e.g. the account was deactivated. */
    authProblem?: string
  }
}

export const MESSAGES = {
  signIn: 'Sign in to continue.',
  badCredentials: 'Username or password is incorrect.',
  inactive: 'This account is deactivated. Ask an administrator to reactivate it.',
  mustChangePassword: 'Change your password before continuing.',
  wrongRole: "Your access level doesn't allow this. Ask an admin to change it.",
  accountMismatch: "This account's type doesn't match its record. Ask an admin to fix the account.",
} as const

/** Account + subtype → effective role. Null when the subtype row is missing (R10 mismatch). */
export function toCurrentUser(profile: AccountProfile): CurrentUser | null {
  const { account, staff, passenger } = profile
  const base = {
    accountId: account.ACCOUNT_ID,
    username: account.USERNAME,
    accountType: account.ACCOUNT_TYPE,
    mustChangePassword: account.MUST_CHANGE_PASSWORD === 'T',
  }
  if (account.ACCOUNT_TYPE === 'STAFF') {
    if (!staff) return null
    return {
      ...base,
      permissionLevel: staff.PERMISSION_LEVEL,
      role: staff.PERMISSION_LEVEL,
      displayName: `${staff.FIRST_NAME} ${staff.LAST_NAME}`,
      passengerId: null,
    }
  }
  if (!passenger) return null
  return {
    ...base,
    permissionLevel: null,
    role: 'PASSENGER',
    displayName: `${passenger.FIRST_NAME} ${passenger.LAST_NAME}`,
    passengerId: passenger.PASSENGER_ID,
  }
}

/**
 * Resolves `req.session.accountId` to `req.user` on every request. A session whose account
 * is gone, deactivated or malformed is dropped, so it stops working immediately.
 */
export function loadUser(accounts: AccountRepository): RequestHandler {
  return async (req, _res, next) => {
    req.user = null
    const accountId = req.session?.accountId
    if (accountId === undefined) return next()
    const profile = await accounts.getProfile(accountId)
    const user = profile && profile.account.IS_ACTIVE === 'T' ? toCurrentUser(profile) : null
    if (user) {
      req.user = user
    } else {
      req.authProblem = profile?.account.IS_ACTIVE === 'F' ? MESSAGES.inactive : profile ? MESSAGES.accountMismatch : MESSAGES.signIn
      delete req.session.accountId
    }
    next()
  }
}

const isPublic = (roles: readonly Access[]) => roles.includes('PUBLIC')

/**
 * RBAC for one endpoint: PUBLIC → anyone; otherwise 401 without a usable session,
 * 403 while a password change is pending (unless the endpoint allows it), 403 for a wrong role.
 */
export function requireRole(endpoint: Pick<EndpointDef, 'roles' | 'allowDuringPasswordReset'>): RequestHandler {
  const roles = endpoint.roles
  return (req, _res, next) => {
    if (isPublic(roles)) return next()
    const user = req.user
    if (!user) return next(unauthenticated(req.authProblem ?? MESSAGES.signIn))
    if (user.mustChangePassword && !endpoint.allowDuringPasswordReset) return next(forbidden(MESSAGES.mustChangePassword))
    if (!roles.includes(user.role satisfies Role)) return next(forbidden(MESSAGES.wrongRole, 'R9_PERMISSION'))
    next()
  }
}
