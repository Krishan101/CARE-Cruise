/** AK_CABIN_OCCUPANCY — passenger assigned to a booked cabin. PK (TRIP_ID, STATEROOM_ID, PASSENGER_ID); (TRIP_ID, STATEROOM_ID) FK -> AK_STATEROOM_BOOKING. */
export type CabinOccupancy = {
  TRIP_ID: number
  STATEROOM_ID: number
  PASSENGER_ID: number
}
