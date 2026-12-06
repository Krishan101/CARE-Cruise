import { isApiError } from './api.ts'

/** Where an error should be shown: under one field, or once for the whole form/page. */
export interface InlineError {
  /** Request field the message belongs to (show it under that control), if any. */
  field?: string
  /** Shared rule id (R1–R10) when the server rejected the action on a rule. */
  rule?: string
  message: string
}

/**
 * Map any thrown value to an inline message. Server messages are already
 * written for people (they name the real thing), so they pass through as is.
 * Usage: `const err = toInlineError(mutation.error)` then
 * `<FormField error={err?.field === 'email' ? err.message : undefined} />`
 */
export function toInlineError(e: unknown): InlineError | null {
  if (e == null) return null
  if (isApiError(e)) return { field: e.field, rule: e.rule, message: e.message }
  return { message: 'Something went wrong. Try again, and if it keeps happening tell your administrator.' }
}

/** The message for one field from an error, or undefined when it belongs elsewhere. */
export function fieldError(e: unknown, field: string): string | undefined {
  const err = toInlineError(e)
  return err?.field === field ? err.message : undefined
}
