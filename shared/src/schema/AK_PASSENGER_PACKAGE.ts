/** AK_PASSENGER_PACKAGE — package bought by a passenger for a trip. PK (PASSENGER_ID, TRIP_ID, PACKAGE_ID). */
export type PassengerPackage = {
  PASSENGER_ID: number
  TRIP_ID: number
  PACKAGE_ID: number
  /** ISO date YYYY-MM-DD */
  PURCHASE_DATE: string
}
