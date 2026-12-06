/** AK_TRIP_STATEROOM — per-trip cabin price list. PK (TRIP_ID, STATEROOM_ID). */
export type TripStateroom = {
  TRIP_ID: number
  STATEROOM_ID: number
  /** money >= 0 */
  PRICE_PER_NIGHT_USD: number
  /** money >= 0; extra charge per passenger per night */
  EXTRA_PRICE_PER_PAX_NIGHT: number | null
}
