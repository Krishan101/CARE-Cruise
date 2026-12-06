/** AK_STATEROOM_BOOKING — a group's booking of a trip cabin. PK (TRIP_ID, STATEROOM_ID) FK -> AK_TRIP_STATEROOM; one booking per trip-cabin. */
export type StateroomBooking = {
  TRIP_ID: number
  STATEROOM_ID: number
  GROUP_ID: number
  /** ISO date YYYY-MM-DD */
  BOOKING_DATE: string
}
