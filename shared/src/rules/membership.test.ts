import { describe, expect, it } from 'vitest'
import { cabinBelongsToTripShip, findOtherGroupOnTrip, isGroupMember } from './membership.ts'

describe('R1 one group per trip', () => {
  const memberships = [
    { GROUP_ID: 1, PASSENGER_ID: 10, TRIP_ID: 100 },
    { GROUP_ID: 2, PASSENGER_ID: 11, TRIP_ID: 200 },
  ]
  it('allows a passenger with no group on this trip', () => {
    expect(findOtherGroupOnTrip(11, 100, memberships, 3)).toBeUndefined()
  })
  it('blocks a passenger already in another group on this trip', () => {
    expect(findOtherGroupOnTrip(10, 100, memberships, 3)).toEqual(memberships[0])
  })
  it('ignores the group being edited', () => {
    expect(findOtherGroupOnTrip(10, 100, memberships, 1)).toBeUndefined()
  })
})

describe('R4 cabin on trip ship', () => {
  it('passes on the same ship', () => {
    expect(cabinBelongsToTripShip({ SHIP_ID: 1 }, { SHIP_ID: 1 })).toBe(true)
  })
  it('fails on another ship', () => {
    expect(cabinBelongsToTripShip({ SHIP_ID: 2 }, { SHIP_ID: 1 })).toBe(false)
  })
})

describe('R7 occupant is a group member', () => {
  const members = [{ PASSENGER_ID: 10 }, { PASSENGER_ID: 11 }]
  it('passes for a member', () => expect(isGroupMember(11, members)).toBe(true))
  it('fails for a non-member', () => expect(isGroupMember(12, members)).toBe(false))
})
