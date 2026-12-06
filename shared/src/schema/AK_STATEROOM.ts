import type { Location } from './enums.ts'

/** AK_STATEROOM — a cabin on a ship. PK STATEROOM_ID; UNIQUE(SHIP_ID, CABIN_NUMBER). */
export type Stateroom = {
  STATEROOM_ID: number
  SHIP_ID: number
  STATEROOM_TYPE_ID: number
  LOCATION: Location
  /** int > 0 */
  DECK_NUMBER: number
  CABIN_NUMBER: string
}
