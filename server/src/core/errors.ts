import type { ErrorRequestHandler, RequestHandler } from 'express'
import { HTTP_STATUS_BY_CODE, type ApiError, type ErrorCode } from '@care/shared/api'
import type { RuleId } from '@care/shared/rules'

/** Shared codes plus two the server alone emits (not in `apiErrorSchema`). */
export type ServerErrorCode = ErrorCode

const STATUS: Record<ServerErrorCode, number> = HTTP_STATUS_BY_CODE

type Extra = { rule?: string; field?: string; existingId?: number }

/** Throw from any handler/middleware; the error mapper turns it into the STACK.md error shape. */
export class AppError extends Error {
  readonly code: ServerErrorCode
  readonly status: number
  readonly extra: Extra

  constructor(code: ServerErrorCode, message: string, extra: Extra = {}) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.status = STATUS[code]
    this.extra = extra
  }

  toBody(): { error: Omit<ApiError['error'], 'code'> & { code: ServerErrorCode } } {
    const { rule, field, existingId } = this.extra
    return {
      error: {
        code: this.code,
        message: this.message,
        ...(rule !== undefined && { rule }),
        ...(field !== undefined && { field }),
        ...(existingId !== undefined && { existingId }),
      },
    }
  }
}

export const validationError = (message: string, field?: string) => new AppError('VALIDATION', message, { field })
/** Use `ruleMessage(rule, ctx)` from @care/shared/rules for the message. */
export const ruleViolation = (rule: RuleId, message: string, field?: string) =>
  new AppError('RULE_VIOLATION', message, { rule, field })
export const unauthenticated = (message = 'Sign in to continue.') => new AppError('UNAUTHENTICATED', message)
export const forbidden = (message = "Your access level doesn't allow this. Ask an admin to change it.", rule?: RuleId) =>
  new AppError('FORBIDDEN', message, { rule })
export const notFound = (message: string) => new AppError('NOT_FOUND', message)
/** `existingId` lets the UI link to the record that already exists (e.g. a passenger with this email). */
export const conflict = (message: string, existingId?: number, field?: string) =>
  new AppError('CONFLICT', message, { existingId, field })
/** R5: pass `ruleMessage('R5_STRUCTURE_LOCKED', { tripName, shipName })`. */
export const structureLocked = (message: string) =>
  new AppError('STRUCTURE_LOCKED', message, { rule: 'R5_STRUCTURE_LOCKED' })
export const notImplemented = (message: string) => new AppError('NOT_IMPLEMENTED', message)

/** Unknown /api/* route. */
export const apiNotFound: RequestHandler = (req, _res, next) => {
  next(notFound(`No API route for ${req.method} ${req.originalUrl.split('?')[0]}.`))
}

function isBodyParseError(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { type?: unknown }).type === 'entity.parse.failed'
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err)
  const appError =
    err instanceof AppError
      ? err
      : isBodyParseError(err)
        ? validationError('The request body is not valid JSON.')
        : null
  if (appError) {
    res.status(appError.status).json(appError.toBody())
    return
  }
  console.error(err)
  const internal = new AppError('INTERNAL', 'Something went wrong on the server. Try again.')
  res.status(internal.status).json(internal.toBody())
}
