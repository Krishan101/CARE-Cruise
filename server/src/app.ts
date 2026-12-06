import express from 'express'
import { loadUser } from './core/auth.ts'
import { apiNotFound, errorHandler } from './core/errors.ts'
import type { Handlers } from './core/handler.ts'
import { endpointRouter } from './core/registry.ts'
import { sessionMiddleware } from './core/session.ts'
import { createDataContext, createDb, type Db } from './data/index.ts'

export type AppOptions = {
  /** Defaults to `DATA_SOURCE` (mock when unset). Tests pass `createMockDb()` for a fresh store. */
  db?: Db
  /** Override the module handler maps (tests). */
  modules?: Record<string, Handlers>
}

export function createApp(options: AppOptions = {}) {
  const data = createDataContext(options.db ?? createDb(process.env.DATA_SOURCE || 'mock'))
  const app = express()
  app.use(express.json())

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true })
  })

  app.use('/api', sessionMiddleware(), loadUser(data.repos.accounts))
  app.use(endpointRouter(data, options.modules))
  app.use('/api', apiNotFound)
  app.use(errorHandler)
  return app
}

export const app = createApp()
