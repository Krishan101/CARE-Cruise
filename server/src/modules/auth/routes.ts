import bcrypt from 'bcryptjs'
import { MESSAGES, toCurrentUser } from '../../core/auth.ts'
import { AppError, notFound, unauthenticated, validationError } from '../../core/errors.ts'
import type { Handlers } from '../../core/handler.ts'
import { destroySession, regenerateSession, saveSession, SESSION_COOKIE } from '../../core/session.ts'

/** S1: login, logout, me (built in F5) and change password. */
export const handlers: Handlers = {
  'auth.login': async ({ body, data, req }) => {
    const { accounts } = data.repos
    const account = await accounts.findByUsername(body.username)
    const ok = account ? await bcrypt.compare(body.password, account.PASSWORD_HASH) : false
    if (!account || !ok) throw unauthenticated(MESSAGES.badCredentials)
    if (account.IS_ACTIVE !== 'T') throw unauthenticated(MESSAGES.inactive)
    const profile = await accounts.getProfile(account.ACCOUNT_ID)
    const user = profile ? toCurrentUser(profile) : null
    if (!user) throw new AppError('FORBIDDEN', MESSAGES.accountMismatch, { rule: 'R10_ACCOUNT_TYPE_MISMATCH' })
    await regenerateSession(req)
    req.session.accountId = user.accountId
    await saveSession(req)
    return user
  },

  'auth.logout': async ({ req, res }) => {
    await destroySession(req)
    res.clearCookie(SESSION_COOKIE)
    return { ok: true }
  },

  'auth.me': ({ user }) => user,

  /** Checks the current password, stores the new hash and clears the forced reset. */
  'auth.changePassword': async ({ body, user, data }) => {
    const row = data.db.store.tables.AK_USER_ACCOUNT.find((a) => a.ACCOUNT_ID === user.accountId)
    if (!row) throw notFound('Account not found')
    if (!(await bcrypt.compare(body.currentPassword, row.PASSWORD_HASH))) {
      throw validationError('Current password is incorrect.', 'currentPassword')
    }
    const hash = await bcrypt.hash(body.newPassword, 10)
    await data.db.transaction(() => {
      const fresh = data.db.store.tables.AK_USER_ACCOUNT.find((a) => a.ACCOUNT_ID === user.accountId)!
      fresh.PASSWORD_HASH = hash
      fresh.MUST_CHANGE_PASSWORD = 'F'
    })
    const profile = await data.repos.accounts.getProfile(user.accountId)
    return profile ? toCurrentUser(profile)! : { ...user, mustChangePassword: false }
  },
}
