import type { Request, RequestHandler } from 'express'
import session from 'express-session'

declare module 'express-session' {
  interface SessionData {
    accountId: number
  }
}

export const SESSION_COOKIE = 'care.sid'
const DEV_SECRET = 'care-dev-session-secret'

/** Cookie session; in-memory store (fine for dev and the mock data source). */
export function sessionMiddleware(secret = process.env.SESSION_SECRET): RequestHandler {
  if (!secret && process.env.NODE_ENV === 'production') throw new Error('SESSION_SECRET is required in production')
  return session({
    name: SESSION_COOKIE,
    secret: secret || DEV_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 8 * 60 * 60 * 1000 },
  })
}

/** New session id for this request (call on login to prevent session fixation). */
export const regenerateSession = (req: Request) =>
  new Promise<void>((resolve, reject) => req.session.regenerate((err) => (err ? reject(err) : resolve())))

export const saveSession = (req: Request) =>
  new Promise<void>((resolve, reject) => req.session.save((err) => (err ? reject(err) : resolve())))

export const destroySession = (req: Request) =>
  new Promise<void>((resolve, reject) => req.session.destroy((err) => (err ? reject(err) : resolve())))
