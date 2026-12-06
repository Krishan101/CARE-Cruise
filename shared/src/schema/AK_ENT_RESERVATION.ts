/** AK_ENT_RESERVATION — a group's entertainment reservation. PK RESERVATION_ID. */
export type EntReservation = {
  RESERVATION_ID: number
  GROUP_ID: number
  ENTERTAINMENT_ID: number
  /** ISO 8601 */
  RESERVATION_DATETIME: string | null
}
