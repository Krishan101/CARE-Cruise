import { describe, expect, it } from 'vitest'
import {
  ACCOUNT_TYPES,
  EMAIL_PATTERN,
  GENDERS,
  LOCATIONS,
  MAX_LEN,
  PACKAGE_CATEGORIES,
  PAYMENT_METHODS,
  PERMISSION_LEVELS,
  PHONE_PATTERN,
  PRICING_UNITS,
  RESTAURANT_CATEGORIES,
  TF_VALUES,
} from './index.ts'

describe('enums match SCHEMA.md CHECK domains', () => {
  it('LOCATIONS in R8 price order', () => {
    expect(LOCATIONS).toEqual(['FORWARD', 'AFTER', 'LEFT', 'RIGHT'])
  })
  it('other enums', () => {
    expect(TF_VALUES).toEqual(['T', 'F'])
    expect(PACKAGE_CATEGORIES).toEqual(['BEVERAGE', 'INTERNET', 'DINING'])
    expect(PRICING_UNITS).toEqual(['PER_NIGHT', 'PER_TRIP'])
    expect(RESTAURANT_CATEGORIES).toEqual(['BUFFET', 'SPECIALTY', 'CAFE', 'BAR'])
    expect(GENDERS).toEqual(['MALE', 'FEMALE', 'OTHER'])
    expect(ACCOUNT_TYPES).toEqual(['STAFF', 'PASSENGER'])
    expect(PERMISSION_LEVELS).toEqual(['ADMIN', 'TRIPS_AND_BOOKINGS', 'BOOKINGS_ONLY'])
    expect(PAYMENT_METHODS).toEqual(['CASH', 'CREDIT', 'DEBIT', 'WALLET'])
  })
})

describe('CHECK patterns', () => {
  it('EMAIL_PATTERN', () => {
    expect(EMAIL_PATTERN.test('jane.doe@example.com')).toBe(true)
    expect(EMAIL_PATTERN.test('jane doe@example')).toBe(false)
    expect(EMAIL_PATTERN.test('no-at-sign.com')).toBe(false)
  })
  it('PHONE_PATTERN', () => {
    expect(PHONE_PATTERN.test('+1 (305) 555-0100')).toBe(true)
    expect(PHONE_PATTERN.test('555-01')).toBe(false)
    expect(PHONE_PATTERN.test('call me 5550100')).toBe(false)
  })
  it('MAX_LEN sample', () => {
    expect(MAX_LEN['AK_PASSENGER.EMAIL']).toBe(120)
    expect(MAX_LEN['AK_RESTAURANT.OPEN_TIME']).toBe(8)
  })
})
