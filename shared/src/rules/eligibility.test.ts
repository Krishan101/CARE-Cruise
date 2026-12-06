import { describe, expect, it } from 'vitest'
import { entertainmentEligibility, packageEligibility } from './eligibility.ts'

const start = '2026-04-12'

describe('R6 package age at trip start', () => {
  it('allows 5+ for a package with no MIN_AGE', () => {
    expect(packageEligibility({ MIN_AGE: null }, '2021-04-12', start)).toEqual({ ok: true })
  })
  it('blocks under 5 even with no MIN_AGE', () => {
    expect(packageEligibility({ MIN_AGE: null }, '2021-04-13', start)).toEqual({
      ok: false,
      rule: 'R6_PACKAGE_AGE',
      minAge: 5,
      age: 4,
    })
  })
  it('blocks below MIN_AGE 21', () => {
    expect(packageEligibility({ MIN_AGE: 21 }, '2011-01-01', start)).toEqual({
      ok: false,
      rule: 'R6_PACKAGE_AGE',
      minAge: 21,
      age: 15,
    })
  })
  it('allows on the 21st birthday', () => {
    expect(packageEligibility({ MIN_AGE: 21 }, '2005-04-12', start)).toEqual({ ok: true })
  })
  it('reports the 5+ bound for an under-5 on a 21+ package', () => {
    const r = packageEligibility({ MIN_AGE: 21 }, '2023-01-01', start)
    expect(r.ok === false && r.minAge).toBe(5)
  })
})

describe('ENT_MIN_AGE', () => {
  it('allows anyone when MIN_AGE is null', () => {
    expect(entertainmentEligibility({ MIN_AGE: null }, '2024-01-01', start)).toEqual({ ok: true })
  })
  it('allows at MIN_AGE on the given date', () => {
    expect(entertainmentEligibility({ MIN_AGE: 18 }, '2008-04-14', '2026-04-14')).toEqual({ ok: true })
  })
  it('blocks below MIN_AGE', () => {
    expect(entertainmentEligibility({ MIN_AGE: 18 }, '2008-04-15', '2026-04-14')).toEqual({
      ok: false,
      rule: 'ENT_MIN_AGE',
      minAge: 18,
      age: 17,
    })
  })
})
