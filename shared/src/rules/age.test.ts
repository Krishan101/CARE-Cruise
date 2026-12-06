import { describe, expect, it } from 'vitest'
import { ageOn } from './age.ts'
import { daysBetween, normDateTime } from './dates.ts'
import { defaultPassengerPassword } from './password.ts'

describe('ageOn', () => {
  it('counts the birthday itself', () => {
    expect(ageOn('2021-04-12', '2026-04-12')).toBe(5)
    expect(ageOn('2021-04-13', '2026-04-12')).toBe(4)
  })
  it('accepts a datetime as the reference', () => {
    expect(ageOn('2005-04-12', '2026-04-12T17:00:00')).toBe(21)
  })
  it('leap-day DOB turns over on 1 Mar in non-leap years', () => {
    expect(ageOn('2000-02-29', '2001-02-28')).toBe(0)
    expect(ageOn('2000-02-29', '2001-03-01')).toBe(1)
    expect(ageOn('2000-02-29', '2004-02-29')).toBe(4)
  })
  it('handles month and year boundaries', () => {
    expect(ageOn('1985-12-31', '2026-01-01')).toBe(40)
  })
})

describe('dates', () => {
  it('daysBetween crosses month and year ends', () => {
    expect(daysBetween('2026-01-28', '2026-02-04')).toBe(7)
    expect(daysBetween('2026-12-28', '2027-01-04')).toBe(7)
    expect(daysBetween('2028-02-27', '2028-03-01')).toBe(3)
  })
  it('normDateTime pads seconds and accepts a space separator', () => {
    expect(normDateTime('2026-04-12 17:00')).toBe('2026-04-12T17:00:00')
    expect(() => normDateTime('12/04/2026')).toThrow(RangeError)
  })
})

describe('defaultPassengerPassword', () => {
  it('is YYYYMMDD of the DOB', () => {
    expect(defaultPassengerPassword('1985-03-14')).toBe('19850314')
  })
  it('rejects a malformed DOB', () => {
    expect(() => defaultPassengerPassword('14/03/1985')).toThrow(RangeError)
  })
})
