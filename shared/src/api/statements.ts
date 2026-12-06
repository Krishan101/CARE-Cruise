import { z } from 'zod'
import { moneySchema, signedMoneySchema } from './common.ts'

// Group statement (S12, handoff §8). Lines mirror groupStatement() in @care/shared/rules.
// GET /api/groups/:groupId/statement

export const BALANCE_STATUSES = ['OWING', 'PAID', 'CREDIT'] as const
export type BalanceStatus = (typeof BALANCE_STATUSES)[number]

export const STATEMENT_SECTIONS = ['CABINS', 'PACKAGES', 'ENTERTAINMENT'] as const
export type StatementSection = (typeof STATEMENT_SECTIONS)[number]

export const statementLineSchema = z.object({
  section: z.enum(STATEMENT_SECTIONS),
  /** e.g. "742 Balcony", "Drinks classic". */
  label: z.string(),
  /** The arithmetic shown to staff, e.g. "$310.00 × 7 nights". */
  working: z.string(),
  amount: moneySchema,
})
export type StatementLine = z.infer<typeof statementLineSchema>

/** Balance = charges − payments. Positive → OWING, 0 → PAID, negative → CREDIT. */
export const groupBalanceSchema = z.object({
  balance: signedMoneySchema,
  status: z.enum(BALANCE_STATUSES),
})
export type GroupBalance = z.infer<typeof groupBalanceSchema>

export const groupStatementSchema = groupBalanceSchema.extend({
  lines: z.array(statementLineSchema),
  /** Σ line amounts. */
  charges: moneySchema,
  /** Σ payments. */
  payments: moneySchema,
})
export type GroupStatement = z.infer<typeof groupStatementSchema>
