import { describe, expect, it } from 'vitest'
import { locationPriceOrderOk, priceBoundsFor, priceWithinBounds, suggestLocationPrices, type LocationPrice } from './pricing.ts'

const OCEAN = 2
const SUITE = 4
// W4 ladder for Ocean view
const ocean: LocationPrice[] = [
  { stateroomTypeId: OCEAN, location: 'FORWARD', price: 200 },
  { stateroomTypeId: OCEAN, location: 'AFTER', price: 205 },
  { stateroomTypeId: OCEAN, location: 'AFTER', price: 215 },
  { stateroomTypeId: OCEAN, location: 'LEFT', price: 240 },
  { stateroomTypeId: OCEAN, location: 'RIGHT', price: 255 },
]

describe('R8 location price order', () => {
  it('passes an ascending ladder', () => {
    expect(locationPriceOrderOk(ocean)).toEqual({ ok: true, violations: [] })
  })
  it('compares only within a stateroom type', () => {
    const suite: LocationPrice = { stateroomTypeId: SUITE, location: 'FORWARD', price: 520 }
    expect(locationPriceOrderOk([...ocean, suite]).ok).toBe(true)
  })
  it('skips locations with no priced cabins', () => {
    const r = locationPriceOrderOk([
      { stateroomTypeId: OCEAN, location: 'FORWARD', price: 200 },
      { stateroomTypeId: OCEAN, location: 'RIGHT', price: 190 },
    ])
    expect(r.violations).toEqual([{ stateroomTypeId: OCEAN, location: 'RIGHT', boundLocation: 'FORWARD', boundPrice: 200 }])
  })
  it('flags a Left price not above every After price (W4 cabin 746)', () => {
    const r = locationPriceOrderOk([...ocean, { stateroomTypeId: OCEAN, location: 'LEFT', price: 195 }])
    expect(r).toEqual({
      ok: false,
      violations: [{ stateroomTypeId: OCEAN, location: 'LEFT', boundLocation: 'AFTER', boundPrice: 215 }],
    })
  })
  it('treats equal prices across locations as a violation', () => {
    const r = locationPriceOrderOk([
      { stateroomTypeId: OCEAN, location: 'FORWARD', price: 200 },
      { stateroomTypeId: OCEAN, location: 'AFTER', price: 200 },
    ])
    expect(r.ok).toBe(false)
  })
})

describe('priceBoundsFor', () => {
  it('gives the nearest exclusive bounds', () => {
    expect(priceBoundsFor(ocean, OCEAN, 'LEFT')).toEqual({ min: 215, minLocation: 'AFTER', max: 255, maxLocation: 'RIGHT' })
    expect(priceBoundsFor(ocean, OCEAN, 'FORWARD')).toEqual({ max: 205, maxLocation: 'AFTER' })
    expect(priceBoundsFor(ocean, SUITE, 'LEFT')).toEqual({})
  })
  it('priceWithinBounds is exclusive', () => {
    const b = priceBoundsFor(ocean, OCEAN, 'LEFT')
    expect(priceWithinBounds(230, b)).toBe(true)
    expect(priceWithinBounds(215, b)).toBe(false)
    expect(priceWithinBounds(255, b)).toBe(false)
  })
})

describe('suggestLocationPrices', () => {
  it('ascends by step', () => {
    expect(suggestLocationPrices(200, 15)).toEqual({ FORWARD: 200, AFTER: 215, LEFT: 230, RIGHT: 245 })
  })
  it('rounds to cents without float drift', () => {
    expect(suggestLocationPrices(0.1, 0.2)).toEqual({ FORWARD: 0.1, AFTER: 0.3, LEFT: 0.5, RIGHT: 0.7 })
  })
  it('rejects a step of 0 or less', () => {
    expect(() => suggestLocationPrices(200, 0)).toThrow(RangeError)
    expect(() => suggestLocationPrices(200, -5)).toThrow(RangeError)
  })
})
