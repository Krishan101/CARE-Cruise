/** AK_TRIP — a voyage. PK TRIP_ID. No dates stored; start/end/nights derive from segments. */
export type Trip = {
  TRIP_ID: number
  SHIP_ID: number
  TRIP_NAME: string
}
