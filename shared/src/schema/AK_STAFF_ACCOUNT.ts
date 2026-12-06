import type { PermissionLevel } from './enums.ts'

/** AK_STAFF_ACCOUNT — staff subtype of AK_USER_ACCOUNT. PK/FK ACCOUNT_ID. */
export type StaffAccount = {
  ACCOUNT_ID: number
  FIRST_NAME: string
  LAST_NAME: string
  PERMISSION_LEVEL: PermissionLevel
}
