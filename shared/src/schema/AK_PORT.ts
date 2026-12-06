/** AK_PORT — a port of call. PK PORT_ID. */
export type Port = {
  PORT_ID: number
  PORT_NAME: string
  STREET_ADDRESS: string
  CITY: string
  STATE: string | null
  COUNTRY: string
  POSTAL_CODE: string | null
  NEAREST_AIRPORT_NAME: string
  /** int >= 0 */
  NUM_PARKING_SPOTS: number
}
