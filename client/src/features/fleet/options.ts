import { LOCATIONS, RESTAURANT_CATEGORIES } from '@care/shared/schema'
import type { RestaurantCategory } from '@care/shared/schema'
import { locationLabel } from '@care/shared/rules'
import { EMPTY_VALUE } from '../../ui/index.ts'

export interface Option {
  value: string
  label: string
}

export const LOCATION_OPTIONS: Option[] = LOCATIONS.map((l) => ({ value: l, label: locationLabel(l) }))

const CATEGORY_LABELS: Record<RestaurantCategory, string> = {
  BUFFET: 'Buffet',
  SPECIALTY: 'Specialty',
  CAFE: 'Café',
  BAR: 'Bar',
}

export const categoryLabel = (c: RestaurantCategory) => CATEGORY_LABELS[c]

export const CATEGORY_OPTIONS: Option[] = RESTAURANT_CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] }))

/**
 * Picker options from the catalog (S3) merged with names already on the ship, so the
 * pickers still work while the catalog endpoint is unavailable. Sorted by name.
 */
export function mergeOptions(catalog: Option[] | undefined, onShip: Option[]): Option[] {
  const byId = new Map<string, string>()
  for (const o of onShip) byId.set(o.value, o.label)
  for (const o of catalog ?? []) byId.set(o.value, o.label)
  return [...byId].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label))
}

/** The option's name, or a plain stand-in when the catalog hasn't named it. */
export function optionLabel(options: Option[], value: string | null, noun: string): string {
  if (value === null) return EMPTY_VALUE
  return options.find((o) => o.value === value)?.label ?? `${noun} ${value}`
}
