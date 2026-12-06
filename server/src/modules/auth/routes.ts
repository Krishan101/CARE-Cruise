import bcrypt from 'bcryptjs'
import { MESSAGES, toCurrentUser } from '../../core/auth.ts'
import { AppError, unauthenticated } from '../../core/errors.ts'
import type { Handlers } from '../../core/handler.ts'
import { destroySession, regenerateSession, saveSession, SESSION_COOKIE } from '../../core/session.ts'

/** S1 — login / logout / me are real (F5). `auth.changePassword` is left for S1 (answers 501). */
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
}
