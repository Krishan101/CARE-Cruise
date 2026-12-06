import { z } from 'zod'
import { EMAIL_PATTERN, MAX_LEN, PHONE_PATTERN, TF_VALUES } from '../schema/index.ts'

// ---------------------------------------------------------------------------
// Error shape (STACK.md §API conventions)
// ---------------------------------------------------------------------------

export const ERROR_CODES = [
  'VALIDATION',
  'RULE_VIOLATION',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'STRUCTURE_LOCKED',
  'NOT_IMPLEMENTED',
  'INTERNAL',
] as const
export type ErrorCode = (typeof ERROR_CODES)[number]

/** Suggested HTTP status per error code (server error mapper). */
export const HTTP_STATUS_BY_CODE: Record<ErrorCode, number> = {
  VALIDATION: 400,
  RULE_VIOLATION: 422,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  STRUCTURE_LOCKED: 423,
  NOT_IMPLEMENTED: 501,
  INTERNAL: 500,
}

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.enum(ERROR_CODES),
    /** Rule id, e.g. 'R2_CABIN_CAPACITY'. Numbering matches handoff §7 (R1–R10). */
    rule: z.string().min(1).optional(),
    message: z.string(),
    /** Request field the error belongs to, for inline display. */
    field: z.string().optional(),
    /**
     * CONFLICT only: id of the existing record that caused it
     * (e.g. the passenger that already has this email/phone), so the UI can link to it.
     */
    existingId: z.number().int().positive().optional(),
  }),
})
export type ApiError = z.infer<typeof apiErrorSchema>

/** Body for endpoints with nothing else to return. */
export const okResponseSchema = z.object({ ok: z.literal(true) })
export type OkResponse = z.infer<typeof okResponseSchema>

// ---------------------------------------------------------------------------
// Reusable field schemas
// ---------------------------------------------------------------------------

/** Surrogate id in a JSON body or response. */
export const idSchema = z.number().int().positive()
/** Surrogate id in a URL param or query string (coerced from text). */
export const idParamSchema = z.coerce.number().int().positive()

const hasAtMost2dp = (v: number) => Math.abs(Math.round(v * 100) - v * 100) < 1e-6
const TWO_DP = 'At most 2 decimal places'

/** Money ≥ 0, at most 2 decimal places (USD). */
export const moneySchema = z.number().min(0).refine(hasAtMost2dp, TWO_DP)
/** Money > 0, at most 2 decimal places (payments). */
export const positiveMoneySchema = z.number().positive().refine(hasAtMost2dp, TWO_DP)
/** Money that may be negative (balances: negative = in credit). */
export const signedMoneySchema = z.number().refine(hasAtMost2dp, TWO_DP)

function isRealDate(s: string): boolean {
  const y = Number(s.slice(0, 4))
  const m = Number(s.slice(5, 7))
  const d = Number(s.slice(8, 10))
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

/** Calendar date `YYYY-MM-DD`. */
export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
  .refine(isRealDate, 'Not a real date')

/** Ship-local datetime `YYYY-MM-DDTHH:MM:SS`, no timezone or offset. */
export const dateTimeSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/, 'Use YYYY-MM-DDTHH:MM:SS (ship-local, no timezone)')
  .refine(isRealDate, 'Not a real date')

/** Time of day `HH:MM:SS` (24h). */
export const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/, 'Use HH:MM:SS')

/** CHAR(1) T/F flag. The API itself uses JSON booleans; the server maps to/from this. */
export const tfSchema = z.enum(TF_VALUES)

export const emailSchema = z
  .string()
  .trim()
  .max(MAX_LEN['AK_PASSENGER.EMAIL'])
  .regex(EMAIL_PATTERN, 'Not a valid email address')

export const phoneSchema = z
  .string()
  .trim()
  .max(MAX_LEN['AK_PASSENGER.PHONE'])
  .regex(PHONE_PATTERN, 'Not a valid phone number')

/** Required, trimmed, non-empty text up to `max` characters. */
export const text = (max: number) => z.string().trim().min(1).max(max)

/** Non-negative integer (counts, ages, parking spots). */
export const countSchema = z.number().int().min(0)
/** Positive integer (deck/floor numbers, beds, sqft). */
export const positiveIntSchema = z.number().int().positive()

/** For PATCH bodies: at least one field must be present. */
export const atLeastOneField = (o: Record<string, unknown>) =>
  Object.values(o).some((v) => v !== undefined)
export const AT_LEAST_ONE_FIELD = 'Send at least one field to change'

/** Small reference to a group, e.g. "booked by". */
export const groupRefSchema = z.object({ groupId: idSchema, groupName: z.string() })
export type GroupRef = z.infer<typeof groupRefSchema>

/** Small reference to a passenger. */
export const passengerRefSchema = z.object({ passengerId: idSchema, fullName: z.string() })
export type PassengerRef = z.infer<typeof passengerRefSchema>
