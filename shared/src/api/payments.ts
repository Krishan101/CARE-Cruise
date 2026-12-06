import { z } from 'zod'
import { PAYMENT_METHODS } from '../schema/index.ts'
import { dateSchema, positiveMoneySchema } from './common.ts'

// Payments (S12, all staff). Returns GroupWorkspace. The read shape (`paymentSchema`)
// lives in groups.ts because the workspace embeds it.

// POST /api/groups/:groupId/payments
export const createPaymentBodySchema = z.object({
  date: dateSchema,
  amount: positiveMoneySchema,
  method: z.enum(PAYMENT_METHODS),
})
export type CreatePaymentBody = z.infer<typeof createPaymentBodySchema>
