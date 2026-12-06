import { Router, type RequestHandler } from 'express'
import { ENDPOINTS, type EndpointDef } from '@care/shared/api'
import type { DataContext } from '../data/index.ts'
import { handlers as accounts } from '../modules/accounts/routes.ts'
import { handlers as auth } from '../modules/auth/routes.ts'
import { handlers as bookings } from '../modules/bookings/routes.ts'
import { handlers as catalogs } from '../modules/catalogs/routes.ts'
import { handlers as groups } from '../modules/groups/routes.ts'
import { handlers as packageSales } from '../modules/package-sales/routes.ts'
import { handlers as passengers } from '../modules/passengers/routes.ts'
import { handlers as payments } from '../modules/payments/routes.ts'
import { handlers as portal } from '../modules/portal/routes.ts'
import { handlers as pricing } from '../modules/pricing/routes.ts'
import { handlers as reservations } from '../modules/reservations/routes.ts'
import { handlers as search } from '../modules/search/routes.ts'
import { handlers as ships } from '../modules/ships/routes.ts'
import { handlers as statements } from '../modules/statements/routes.ts'
import { handlers as trips } from '../modules/trips/routes.ts'
import { requireRole } from './auth.ts'
import { notImplemented } from './errors.ts'
import type { Handlers } from './handler.ts'
import { validate } from './validate.ts'

/** Every module's handler map. A slice only replaces its own `routes.ts`; nothing here changes. */
export const MODULE_HANDLERS: Record<string, Handlers> = {
  auth,
  accounts,
  catalogs,
  ships,
  trips,
  pricing,
  passengers,
  groups,
  bookings,
  'package-sales': packageSales,
  reservations,
  payments,
  statements,
  portal,
  search,
}

type AnyHandler = (ctx: Record<string, unknown>) => unknown

/** Merges the module maps; two modules handling the same endpoint is a startup error. */
export function collectHandlers(modules: Record<string, Handlers> = MODULE_HANDLERS): Map<string, AnyHandler> {
  const out = new Map<string, AnyHandler>()
  const owner = new Map<string, string>()
  for (const [moduleName, map] of Object.entries(modules)) {
    for (const [id, handler] of Object.entries(map)) {
      if (!handler) continue
      const prev = owner.get(id)
      if (prev) throw new Error(`Endpoint ${id} is handled by both modules/${prev} and modules/${moduleName}`)
      owner.set(id, moduleName)
      out.set(id, handler as unknown as AnyHandler)
    }
  }
  return out
}

function dispatch(endpoint: EndpointDef, handler: AnyHandler | undefined, data: DataContext): RequestHandler {
  if (!handler) {
    return (_req, _res, next) => {
      next(notImplemented(`${endpoint.method} ${endpoint.path} is not built yet (${endpoint.slice}).`))
    }
  }
  return async (req, res) => {
    const input = req.input ?? { params: undefined, query: undefined, body: undefined }
    const body = await handler({ ...input, user: req.user, data, req, res })
    if (!res.headersSent) res.json(body)
  }
}

/** Mounts every endpoint in `ENDPOINTS` (table order) with RBAC → validation → handler or 501. */
export function endpointRouter(data: DataContext, modules?: Record<string, Handlers>): Router {
  const handlers = collectHandlers(modules)
  const router = Router()
  for (const endpoint of ENDPOINTS as readonly EndpointDef[]) {
    const method = endpoint.method.toLowerCase() as 'get' | 'post' | 'put' | 'patch'
    router[method](endpoint.path, requireRole(endpoint), validate(endpoint), dispatch(endpoint, handlers.get(endpoint.id), data))
  }
  return router
}
