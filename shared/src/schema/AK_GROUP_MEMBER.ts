import type { TF } from './enums.ts'

/** AK_GROUP_MEMBER — passenger membership in a group. PK (GROUP_ID, PASSENGER_ID). */
export type GroupMember = {
  GROUP_ID: number
  PASSENGER_ID: number
  IS_LEAD: TF
}
