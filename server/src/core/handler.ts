import type { Request, Response } from 'express'
import type { z } from 'zod'
import type { EndpointId, EndpointOf } from '@care/shared/api'
import type { DataContext } from '../data/index.ts'
import type { CurrentUser } from './auth.ts'

type RequestPart<Id extends EndpointId, K extends 'params' | 'query' | 'body'> =
  EndpointOf<Id>['request'] extends { [P in K]: infer S extends z.ZodType } ? z.output<S> : undefined

/** Signed-in user; nullable only on PUBLIC endpoints. */
type HandlerUser<Id extends EndpointId> = 'PUBLIC' extends EndpointOf<Id>['roles'][number]
  ? CurrentUser | null
  : CurrentUser

/** Everything a handler needs. Inputs are already validated against the endpoint's Zod schemas. */
export type HandlerContext<Id extends EndpointId> = {
  params: RequestPart<Id, 'params'>
  query: RequestPart<Id, 'query'>
  body: RequestPart<Id, 'body'>
  user: HandlerUser<Id>
  data: DataContext
  req: Request
  /** For status codes or cookies only; return the body instead of calling `res.json`. */
  res: Response
}

export type HandlerResult<Id extends EndpointId> = z.input<EndpointOf<Id>['response']>

/** Returns the response body (sent as JSON with status 200 unless the handler set another). */
export type Handler<Id extends EndpointId> = (
  ctx: HandlerContext<Id>,
) => HandlerResult<Id> | Promise<HandlerResult<Id>>

/** What each `modules/<m>/routes.ts` exports. Endpoints without a handler answer 501. */
export type Handlers = { [Id in EndpointId]?: Handler<Id> }
