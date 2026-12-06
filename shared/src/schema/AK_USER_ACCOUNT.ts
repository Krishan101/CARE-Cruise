import type { AccountType, TF } from './enums.ts'

/** AK_USER_ACCOUNT — login account supertype. PK ACCOUNT_ID; USERNAME UNIQUE. */
export type UserAccount = {
  ACCOUNT_ID: number
  /** len >= 3; passenger accounts use the passenger's email */
  USERNAME: string
  PASSWORD_HASH: string
  IS_ACTIVE: TF
  MUST_CHANGE_PASSWORD: TF
  /** ISO 8601 timestamp */
  CREATED_DATE: string
  /** FK -> AK_USER_ACCOUNT.ACCOUNT_ID of the creator */
  CREATED_BY: number | null
  ACCOUNT_TYPE: AccountType
}
