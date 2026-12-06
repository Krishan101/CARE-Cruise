import { describe, expect, it } from 'vitest'
import { canAddOccupant, cabinCapacityCheck } from './capacity.ts'

const start = '2026-04-12'
const adult = { DATE_OF_BIRTH: '1985-03-14' }
const teen = { DATE_OF_BIRTH: '2011-01-01' }
const toddler = { DATE_OF_BIRTH: '2022-01-01' }
const fiveToday = { DATE_OF_BIRTH: '2021-04-12' }

describe('R2 cabin capacity', () => {
  it('passes when 5+ guests fit; under-5 does not count', () => {
    expect(cabinCapacityCheck(2, [adult, teen, toddler], start)).toEqual({ ok: true, bedsUsed: 2, numBeds: 2 })
  })
  it('fails when 5+ guests exceed beds', () => {
    expect(cabinCapacityCheck(2, [adult, teen, fiveToday], start)).toEqual({ ok: false, bedsUsed: 3, numBeds: 2 })
  })
  it('canAddOccupant always allows an under-5', () => {
    expect(canAddOccupant(2, [adult, teen], toddler, start)).toEqual({ ok: true, bedsUsed: 2, numBeds: 2 })
  })
  it('canAddOccupant blocks a 5+ guest into a full cabin', () => {
    expect(canAddOccupant(2, [adult, teen], fiveToday, start)).toEqual({ ok: false, bedsUsed: 2, numBeds: 2 })
  })
  it('canAddOccupant allows a 5+ guest with a free bed', () => {
    expect(canAddOccupant(2, [adult, toddler], teen, start).ok).toBe(true)
  })
})
