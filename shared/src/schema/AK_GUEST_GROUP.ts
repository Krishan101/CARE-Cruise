/** AK_GUEST_GROUP — a party booking together on a trip. PK GROUP_ID. */
export type GuestGroup = {
  GROUP_ID: number
  TRIP_ID: number
  GROUP_NAME: string
  /** free text, e.g. FAMILY, FRIENDS */
  GROUP_TYPE: string | null
}
