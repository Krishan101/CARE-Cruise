/** AK_ENTERTAINMENT_UNIT — an entertainment venue on a ship. PK (SHIP_ID, ENTERTAINMENT_ID, UNIT_SEQ). */
export type EntertainmentUnit = {
  SHIP_ID: number
  ENTERTAINMENT_ID: number
  /** sequence number among units of the same entertainment on the ship */
  UNIT_SEQ: number
  /** int > 0 */
  FLOOR_NUMBER: number
}
