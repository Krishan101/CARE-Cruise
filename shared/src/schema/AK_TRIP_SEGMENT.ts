/** AK_TRIP_SEGMENT — a port stop in a trip's itinerary. PK (TRIP_ID, SEGMENT_SEQUENCE). */
export type TripSegment = {
  TRIP_ID: number
  SEGMENT_SEQUENCE: number
  PORT_ID: number
  /** ISO 8601; null on the first segment */
  ARRIVAL_DATETIME: string | null
  /** ISO 8601; null on the last segment; > arrival when both set */
  DEPARTURE_DATETIME: string | null
}
