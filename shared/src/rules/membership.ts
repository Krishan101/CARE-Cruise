import type { GroupMember, Stateroom, Trip } from '../schema/index.ts'

/** A group membership joined with its group's trip. */
export type TripMembership = { GROUP_ID: number; PASSENGER_ID: number; TRIP_ID: number }

/**
 * R1: the membership that puts `passengerId` in a group on `tripId`, other than
 * `currentGroupId` (the group being added to). Undefined = allowed.
 */
export function findOtherGroupOnTrip<T extends TripMembership>(
  passengerId: number,
  tripId: number,
  memberships: readonly T[],
  currentGroupId?: number,
): T | undefined {
  return memberships.find(
    (m) => m.PASSENGER_ID === passengerId && m.TRIP_ID === tripId && m.GROUP_ID !== currentGroupId,
  )
}

/** R4: a booked or priced cabin must be on the trip's ship. */
export function cabinBelongsToTripShip(
  stateroom: Pick<Stateroom, 'SHIP_ID'>,
  trip: Pick<Trip, 'SHIP_ID'>,
): boolean {
  return stateroom.SHIP_ID === trip.SHIP_ID
}

/** R7: occupant must be a member of the booking's group (`members` = that group's rows). */
export function isGroupMember(
  passengerId: number,
  members: readonly Pick<GroupMember, 'PASSENGER_ID'>[],
): boolean {
  return members.some((m) => m.PASSENGER_ID === passengerId)
}
