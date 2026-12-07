import type { z } from 'zod'

/**
 * How a field is entered and which CHECK it carries (SCHEMA.md). The shared Zod
 * create schema does the checking; the kind only turns the typed text into the
 * request value and picks a message people can act on.
 */
export type FieldKind =
  | 'text' // required varchar
  | 'optionalText' // nullable varchar; blank saves as None
  | 'count' // int >= 0
  | 'positiveInt' // int > 0
  | 'bathrooms' // decimal(2,1) > 0
  | 'money' // >= 0, 2 decimals
  | 'optionalAge' // nullable int >= 0
  | 'select' // enum

export interface FieldDef {
  key: string
  label: string
  kind: FieldKind
  help?: string
  /** `select` only. */
  options?: readonly { value: string; label: string }[]
}

export type FormValues = Record<string, string>

/** Text shown in the inputs for an existing row (or a blank form). */
export function toFormValues(fields: readonly FieldDef[], row?: Record<string, unknown>): FormValues {
  const out: FormValues = {}
  for (const f of fields) {
    const v = row?.[f.key]
    out[f.key] = v == null ? '' : String(v)
  }
  return out
}

/** Typed text to the request body. Unreadable numbers become NaN so the schema rejects them. */
export function toBody(fields: readonly FieldDef[], values: FormValues): Record<string, unknown> {
  const body: Record<string, unknown> = {}
  for (const f of fields) {
    const raw = values[f.key] ?? ''
    const blank = raw.trim() === ''
    switch (f.kind) {
      case 'text':
        body[f.key] = raw
        break
      case 'optionalText':
        body[f.key] = blank ? null : raw
        break
      case 'select':
        body[f.key] = blank ? undefined : raw
        break
      case 'optionalAge':
        body[f.key] = blank ? null : Number(raw.trim())
        break
      default:
        body[f.key] = blank ? undefined : Number(raw.trim())
    }
  }
  return body
}

function message(f: FieldDef, issue: z.core.$ZodIssue): string {
  switch (f.kind) {
    case 'text':
    case 'optionalText':
      return issue.code === 'too_big'
        ? `Use ${String(issue.maximum)} characters or fewer.`
        : `Enter the ${f.label.toLowerCase()}.`
    case 'count':
      return 'Enter a whole number, 0 or more.'
    case 'positiveInt':
      return 'Enter a whole number greater than 0.'
    case 'bathrooms':
      return 'Enter a number greater than 0 and up to 9.9, with at most 1 decimal place.'
    case 'money':
      return 'Enter an amount of 0 or more, with at most 2 decimal places.'
    case 'optionalAge':
      return 'Enter a whole number, 0 or more, or leave it empty.'
    case 'select':
      return `Choose a ${f.label.toLowerCase()}.`
  }
}

/**
 * Mirrors the server: runs the shared create schema on the body and returns one
 * message per invalid field (empty when the body would be accepted).
 */
export function validate(
  schema: z.ZodType,
  fields: readonly FieldDef[],
  body: Record<string, unknown>,
): Record<string, string> {
  const result = schema.safeParse(body)
  const errors: Record<string, string> = {}
  if (result.success) return errors
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? '')
    const f = fields.find((d) => d.key === key)
    if (f && !errors[key]) errors[key] = message(f, issue)
  }
  return errors
}
