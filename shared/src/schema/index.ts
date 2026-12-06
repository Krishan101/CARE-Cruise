import type { Ship } from './AK_SHIP.ts'
import type { Port } from './AK_PORT.ts'
import type { StateroomType } from './AK_STATEROOM_TYPE.ts'
import type { Entertainment } from './AK_ENTERTAINMENT.ts'
import type { Package } from './AK_PACKAGE.ts'
import type { Stateroom } from './AK_STATEROOM.ts'
import type { EntertainmentUnit } from './AK_ENTERTAINMENT_UNIT.ts'
import type { Restaurant } from './AK_RESTAURANT.ts'
import type { Passenger } from './AK_PASSENGER.ts'
import type { UserAccount } from './AK_USER_ACCOUNT.ts'
import type { StaffAccount } from './AK_STAFF_ACCOUNT.ts'
import type { PassengerAccount } from './AK_PASSENGER_ACCOUNT.ts'
import type { Trip } from './AK_TRIP.ts'
import type { TripSegment } from './AK_TRIP_SEGMENT.ts'
import type { GuestGroup } from './AK_GUEST_GROUP.ts'
import type { GroupMember } from './AK_GROUP_MEMBER.ts'
import type { TripStateroom } from './AK_TRIP_STATEROOM.ts'
import type { StateroomBooking } from './AK_STATEROOM_BOOKING.ts'
import type { CabinOccupancy } from './AK_CABIN_OCCUPANCY.ts'
import type { PassengerPackage } from './AK_PASSENGER_PACKAGE.ts'
import type { EntReservation } from './AK_ENT_RESERVATION.ts'
import type { EntReservationGuest } from './AK_ENT_RESERVATION_GUEST.ts'
import type { Payment } from './AK_PAYMENT.ts'

export * from './enums.ts'
export * from './constraints.ts'
export type {
  Ship,
  Port,
  StateroomType,
  Entertainment,
  Package,
  Stateroom,
  EntertainmentUnit,
  Restaurant,
  Passenger,
  UserAccount,
  StaffAccount,
  PassengerAccount,
  Trip,
  TripSegment,
  GuestGroup,
  GroupMember,
  TripStateroom,
  StateroomBooking,
  CabinOccupancy,
  PassengerPackage,
  EntReservation,
  EntReservationGuest,
  Payment,
}

/** Row type for each AK_ table. */
export type Tables = {
  AK_SHIP: Ship
  AK_PORT: Port
  AK_STATEROOM_TYPE: StateroomType
  AK_ENTERTAINMENT: Entertainment
  AK_PACKAGE: Package
  AK_STATEROOM: Stateroom
  AK_ENTERTAINMENT_UNIT: EntertainmentUnit
  AK_RESTAURANT: Restaurant
  AK_PASSENGER: Passenger
  AK_USER_ACCOUNT: UserAccount
  AK_STAFF_ACCOUNT: StaffAccount
  AK_PASSENGER_ACCOUNT: PassengerAccount
  AK_TRIP: Trip
  AK_TRIP_SEGMENT: TripSegment
  AK_GUEST_GROUP: GuestGroup
  AK_GROUP_MEMBER: GroupMember
  AK_TRIP_STATEROOM: TripStateroom
  AK_STATEROOM_BOOKING: StateroomBooking
  AK_CABIN_OCCUPANCY: CabinOccupancy
  AK_PASSENGER_PACKAGE: PassengerPackage
  AK_ENT_RESERVATION: EntReservation
  AK_ENT_RESERVATION_GUEST: EntReservationGuest
  AK_PAYMENT: Payment
}

export type TableName = keyof Tables
