import { restaurantDraftSchema } from '@care/shared/api'
import type { Restaurant, RestaurantDraft } from '@care/shared/api'
import { MAX_LEN } from '@care/shared/schema'
import type { RestaurantCategory } from '@care/shared/schema'
import { positiveInt } from './draft.ts'

export interface RestaurantValues {
  restaurantId: number | null
  name: string
  category: RestaurantCategory | null
  cuisine: string
  floor: string
  openTime: string
  closeTime: string
  servesDesc: string
}

export const restaurantValues = (r: Restaurant): RestaurantValues => ({
  ...restaurantDraftValues(r),
  restaurantId: r.restaurantId,
})

export const restaurantDraftValues = (d: RestaurantDraft): RestaurantValues => ({
  restaurantId: null,
  name: d.restaurantName,
  category: d.category,
  cuisine: d.cuisine ?? '',
  floor: String(d.floorNumber),
  openTime: d.openTime,
  closeTime: d.closeTime,
  servesDesc: d.servesDesc ?? '',
})

export type Field = 'name' | 'category' | 'cuisine' | 'floor' | 'openTime' | 'closeTime' | 'servesDesc'

const TIME_HELP = 'Use HH:MM:SS, e.g. 17:30:00'

/** Schema path to the cell it belongs to, and plain copy for it. */
const FIELD_ERRORS: Record<string, { field: Field; message: string }> = {
  restaurantName: { field: 'name', message: `Enter a name of at most ${MAX_LEN['AK_RESTAURANT.RESTAURANT_NAME']} characters` },
  category: { field: 'category', message: 'Pick a category' },
  cuisine: { field: 'cuisine', message: `Use at most ${MAX_LEN['AK_RESTAURANT.CUISINE']} characters` },
  floorNumber: { field: 'floor', message: 'Enter a floor number above 0' },
  openTime: { field: 'openTime', message: `Opening time: ${TIME_HELP}` },
  closeTime: { field: 'closeTime', message: `Closing time: ${TIME_HELP}` },
  servesDesc: { field: 'servesDesc', message: `Use at most ${MAX_LEN['AK_RESTAURANT.SERVES_DESC']} characters` },
}

const toInput = (v: RestaurantValues) => ({
  restaurantName: v.name,
  category: v.category,
  cuisine: v.category === 'SPECIALTY' && v.cuisine.trim() ? v.cuisine.trim() : null,
  floorNumber: positiveInt(v.floor),
  openTime: v.openTime.trim(),
  closeTime: v.closeTime.trim(),
  servesDesc: v.servesDesc.trim() || null,
})

/** Validated with the same schema the server uses; the first problem per row. */
export function restaurantError(v: RestaurantValues): { field: Field; message: string } | null {
  const parsed = restaurantDraftSchema.safeParse(toInput(v))
  if (parsed.success) return null
  const path = String(parsed.error.issues[0]?.path[0] ?? 'restaurantName')
  return FIELD_ERRORS[path] ?? { field: 'name', message: parsed.error.issues[0]?.message ?? 'Check this row' }
}

/** Only call on a row with no errors. */
export const toRestaurantDraft = (v: RestaurantValues): RestaurantDraft => restaurantDraftSchema.parse(toInput(v))

export const blankRestaurant = (): RestaurantValues => ({
  restaurantId: null,
  name: '',
  category: null,
  cuisine: '',
  floor: '',
  openTime: '',
  closeTime: '',
  servesDesc: '',
})
