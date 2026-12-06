import { describe, expect, it } from 'vitest'
import { RULES } from './ids.ts'
import { ruleMessage } from './messages.ts'

describe('ruleMessage', () => {
  it('matches DESIGN.md examples', () => {
    expect(ruleMessage(RULES.R1_ONE_GROUP_PER_TRIP, { passengerName: 'Ana Ruiz', groupName: 'Patel family' })).toBe(
      'Ana Ruiz is already in Patel family on this trip',
    )
    expect(ruleMessage(RULES.R2_CABIN_CAPACITY, { cabinNumber: '742', bedsUsed: 2, numBeds: 2 })).toBe(
      'Cabin 742 has 2 of 2 beds used',
    )
    expect(ruleMessage(RULES.R2_CABIN_CAPACITY, { cabinNumber: '742', bedsUsed: 2, numBeds: 2, passengerName: 'Leo' })).toBe(
      'Cabin 742 has 2 of 2 beds used. Assign Leo to another cabin or book a larger one.',
    )
    expect(
      ruleMessage(RULES.R3_TRIP_OVERLAP, {
        tripName: 'Aegean Highlights',
        startDate: '2026-04-18T17:00:00',
        endDate: '2026-04-25T06:00:00',
        shipName: 'Aurora',
      }),
    ).toBe('Overlaps Aegean Highlights (18 to 25 Apr 2026) on Aurora')
    expect(ruleMessage(RULES.R6_PACKAGE_AGE, { minAge: 21, age: 15 })).toBe('Needs 21+')
    expect(ruleMessage(RULES.R6_PACKAGE_AGE, { minAge: 5, age: 4 })).toBe('Under 5')
    expect(ruleMessage(RULES.ENT_MIN_AGE, { minAge: 18 })).toBe('Needs 18+')
    expect(
      ruleMessage(RULES.R8_LOCATION_PRICE_ORDER, {
        location: 'LEFT',
        typeName: 'Ocean view',
        boundLocation: 'AFTER',
        boundPrice: 215,
        direction: 'above',
      }),
    ).toBe('Left must be above every Ocean view After price ($215.00)')
  })

  it('has a plain message for every rule id', () => {
    const ctx = {
      passengerName: 'Ana Ruiz',
      groupName: 'Patel family',
      cabinNumber: '742',
      bedsUsed: 2,
      numBeds: 2,
      tripName: 'Aegean Highlights',
      startDate: '2026-04-18',
      endDate: '2026-04-25',
      shipName: 'Aurora',
      minAge: 21,
      age: 15,
      location: 'LEFT',
      typeName: 'Ocean view',
      boundLocation: 'AFTER',
      boundPrice: 215,
      direction: 'above',
    } as const
    for (const id of Object.values(RULES)) {
      const msg = ruleMessage(id, ctx as never)
      expect(msg.length).toBeGreaterThan(0)
      expect(msg).not.toContain('!')
      expect(msg).not.toContain('undefined')
    }
  })
})
