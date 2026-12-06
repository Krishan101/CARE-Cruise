import type { RequestHandler } from 'express'
import type { z } from 'zod'
import type { EndpointDef } from '@care/shared/api'
import { validationError } from './errors.ts'

export type ValidatedInput = { params: unknown; query: unknown; body: unknown }

declare module 'express-serve-static-core' {
  interface Request {
    /** Parsed params/query/body, set by `validate` (Express 5's `req.query` is read-only). */
    input?: ValidatedInput
  }
}

function parse(schema: z.ZodType | undefined, value: unknown): unknown {
  if (!schema) return undefined
  const result = schema.safeParse(value)
  if (result.success) return result.data
  const issue = result.error.issues[0]
  const field = issue && issue.path.length > 0 ? issue.path.map(String).join('.') : undefined
  throw validationError(issue?.message ?? 'Invalid request', field)
}

/** Validates params, query and body against the endpoint's request schemas; 400 VALIDATION on the first problem. */
export function validate(endpoint: Pick<EndpointDef, 'request'>): RequestHandler {
  const { params, query, body } = endpoint.request
  return (req, _res, next) => {
    req.input = {
      params: parse(params, req.params),
      query: parse(query, req.query),
      body: parse(body, req.body ?? {}),
    }
    next()
  }
}
