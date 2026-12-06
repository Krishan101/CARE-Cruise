import type { PaymentMethod } from './enums.ts'

/** AK_PAYMENT — a payment made by a group. PK PAYMENT_ID. */
export type Payment = {
  PAYMENT_ID: number
  GROUP_ID: number
  /** ISO date YYYY-MM-DD */
  PAYMENT_DATE: string
  /** money > 0 */
  AMOUNT_USD: number
  PAYMENT_METHOD: PaymentMethod
}
