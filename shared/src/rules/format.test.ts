import { describe, expect, it } from 'vitest'
import { formatDate, formatDateRange, formatMoney, plural } from './format.ts'
import { fromCents, toCents } from './money.ts'

describe('formatMoney', () => {
  it('formats with thousands separators and 2 dp', () => {
    expect(formatMoney(1240)).toBe('$1,240.00')
    expect(formatMoney(1234567.5)).toBe('$1,234,567.50')
    expect(formatMoney(0)).toBe('$0.00')
  })
  it('uses U+2212 for negatives', () => {
    expect(formatMoney(-50)).toBe('−$50.00')
    expect(formatMoney(-0.001)).toBe('$0.00')
  })
  it('rounds float drift to cents', () => {
    expect(formatMoney(0.1 + 0.2)).toBe('$0.30')
  })
})

describe('cents', () => {
  it('sums 0.1 + 0.2 exactly in cents', () => {
    expect(fromCents(toCents(0.1) + toCents(0.2))).toBe(0.3)
  })
})

describe('dates', () => {
  it('formats dates and ranges', () => {
    expect(formatDate('2026-04-12T17:00:00')).toBe('12 Apr 2026')
    expect(formatDateRange('2026-04-18', '2026-04-25')).toBe('18 to 25 Apr 2026')
    expect(formatDateRange('2026-04-28', '2026-05-03')).toBe('28 Apr to 3 May 2026')
    expect(formatDateRange('2026-12-28', '2027-01-04')).toBe('28 Dec 2026 to 4 Jan 2027')
  })
  it('pluralises', () => {
    expect(plural(1, 'night')).toBe('1 night')
    expect(plural(7, 'night')).toBe('7 nights')
  })
})
