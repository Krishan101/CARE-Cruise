import { apiErrorSchema } from '@care/shared/api'
import type { ErrorCode } from '@care/shared/api'

/** Error codes from the shared schema, plus the two the client adds itself. */
export type ClientErrorCode = ErrorCode | 'NETWORK' | 'UNKNOWN'

/** Typed error thrown by `api()`. `rule` and `field` come straight from the server body. */
export class ApiError extends Error {
  readonly status: number
  readonly code: ClientErrorCode
  readonly rule?: string
  readonly field?: string
  readonly existingId?: number

  constructor(
    status: number,
    code: ClientErrorCode,
    message: string,
    extra: { rule?: string; field?: string; existingId?: number } = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.rule = extra.rule
    this.field = extra.field
    this.existingId = extra.existingId
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError
}

/** True for endpoints still stubbed (501) until their Phase 2 slice lands. */
export function isNotImplemented(e: unknown): boolean {
  return isApiError(e) && e.code === 'NOT_IMPLEMENTED'
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

/**
 * fetch wrapper: same-origin `/api/...`, cookies included, JSON in and out.
 * Non-2xx responses throw `ApiError`; 501 becomes `NOT_IMPLEMENTED`.
 * Usage: `const me = await api<Me>('GET', '/api/auth/me')`
 */
export async function api<T>(method: Method, path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(path, {
      method,
      credentials: 'include',
      headers: body === undefined ? { Accept: 'application/json' } : { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'NETWORK', 'The server could not be reached. Check your connection and try again.')
  }

  const text = await res.text()
  const json: unknown = text ? safeParse(text) : undefined

  if (res.ok) return json as T

  const parsed = apiErrorSchema.safeParse(json)
  if (parsed.success) {
    const { code, message, rule, field, existingId } = parsed.data.error
    throw new ApiError(res.status, code, message, { rule, field, existingId })
  }
  if (res.status === 501) throw new ApiError(501, 'NOT_IMPLEMENTED', 'This part of CARE is not built yet.')
  throw new ApiError(res.status, 'UNKNOWN', `The server answered with status ${res.status}.`)
}

function safeParse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}
