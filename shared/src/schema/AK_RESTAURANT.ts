import type { RestaurantCategory } from './enums.ts'

/** AK_RESTAURANT — a dining venue on a ship. PK RESTAURANT_ID. */
export type Restaurant = {
  RESTAURANT_ID: number
  SHIP_ID: number
  RESTAURANT_NAME: string
  CATEGORY: RestaurantCategory
  /** specialty restaurants only */
  CUISINE: string | null
  /** int > 0 */
  FLOOR_NUMBER: number
  /** 'HH:MM:SS'; 24h venue = 00:00:00 */
  OPEN_TIME: string
  /** 'HH:MM:SS'; 24h venue = 23:59:59 */
  CLOSE_TIME: string
  SERVES_DESC: string | null
}
