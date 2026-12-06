import { LOCATIONS, type Location } from '../schema/index.ts'
import { fromCents, toCents } from './money.ts'

export type LocationPrice = { stateroomTypeId: number; location: Location; price: number }

export type PriceOrderViolation = {
  stateroomTypeId: number
  /** Location whose prices are not above the previous priced location. */
  location: Location
  /** The lower priced location it must sit above. */
  boundLocation: Location
  /** Highest price at `boundLocation`; every `location` price must exceed it. */
  boundPrice: number
}

export type PriceOrderResult = { ok: boolean; violations: PriceOrderViolation[] }

type Range = { min: number; max: number }

function rangesByLocation(prices: readonly LocationPrice[], stateroomTypeId: number): Map<Location, Range> {
  const out = new Map<Location, Range>()
  for (const p of prices) {
    if (p.stateroomTypeId !== stateroomTypeId) continue
    const c = toCents(p.price)
    const r = out.get(p.location)
    out.set(p.location, r ? { min: Math.min(r.min, c), max: Math.max(r.max, c) } : { min: c, max: c })
  }
  return out
}

/**
 * R8 (signed-off scope: one stateroom type on one trip): for each type, every price at a
 * location is below every price at the next priced location, FORWARD < AFTER < LEFT < RIGHT.
 * Locations with no priced cabins are skipped.
 */
export function locationPriceOrderOk(prices: readonly LocationPrice[]): PriceOrderResult {
  const violations: PriceOrderViolation[] = []
  const typeIds = [...new Set(prices.map((p) => p.stateroomTypeId))]
  for (const typeId of typeIds) {
    const ranges = rangesByLocation(prices, typeId)
    let prev: { location: Location; range: Range } | undefined
    for (const location of LOCATIONS) {
      const range = ranges.get(location)
      if (!range) continue
      if (prev && prev.range.max >= range.min) {
        violations.push({
          stateroomTypeId: typeId,
          location,
          boundLocation: prev.location,
          boundPrice: fromCents(prev.range.max),
        })
      }
      prev = { location, range }
    }
  }
  return { ok: violations.length === 0, violations }
}

/** Exclusive bounds: a new price must be > `min` and < `max` (either may be absent). */
export type PriceBounds = {
  min?: number
  minLocation?: Location
  max?: number
  maxLocation?: Location
}

/**
 * Bounds for a price at `location` within one type (R8). Pass the other cabins' prices
 * (exclude the cabin being edited). `min` = highest lower-location price, `max` = lowest higher one.
 */
export function priceBoundsFor(
  prices: readonly LocationPrice[],
  stateroomTypeId: number,
  location: Location,
): PriceBounds {
  const ranges = rangesByLocation(prices, stateroomTypeId)
  const at = LOCATIONS.indexOf(location)
  const bounds: PriceBounds = {}
  LOCATIONS.forEach((loc, i) => {
    const r = ranges.get(loc)
    if (!r || i === at) return
    if (i < at && (bounds.min === undefined || toCents(bounds.min) <= r.max)) {
      bounds.min = fromCents(r.max)
      bounds.minLocation = loc
    }
    if (i > at && (bounds.max === undefined || toCents(bounds.max) > r.min)) {
      bounds.max = fromCents(r.min)
      bounds.maxLocation = loc
    }
  })
  return bounds
}

/** True when `price` sits strictly inside `bounds`. */
export function priceWithinBounds(price: number, bounds: PriceBounds): boolean {
  const c = toCents(price)
  if (bounds.min !== undefined && c <= toCents(bounds.min)) return false
  if (bounds.max !== undefined && c >= toCents(bounds.max)) return false
  return true
}

/** Auto-suggest (W4): Forward = base, then + step per location, in cents. Step must be > 0. */
export function suggestLocationPrices(base: number, step: number): Record<Location, number> {
  if (!(step > 0)) throw new RangeError('Step must be greater than 0')
  if (!(base >= 0)) throw new RangeError('Base price must be 0 or more')
  const b = toCents(base)
  const s = toCents(step)
  if (s <= 0) throw new RangeError('Step must be at least $0.01')
  return {
    FORWARD: fromCents(b),
    AFTER: fromCents(b + s),
    LEFT: fromCents(b + 2 * s),
    RIGHT: fromCents(b + 3 * s),
  }
}
