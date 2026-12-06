import type { Location } from '../schema/index.ts'
import { formatDateRange, formatMoney } from './format.ts'
import type { RuleId } from './ids.ts'

/** Context each rule's message needs. */
export type RuleContexts = {
  R1_ONE_GROUP_PER_TRIP: { passengerName: string; groupName: string }
  /** `passengerName` adds the "what to do" sentence. */
  R2_CABIN_CAPACITY: { cabinNumber: string; bedsUsed: number; numBeds: number; passengerName?: string }
  R3_TRIP_OVERLAP: { tripName: string; startDate: string; endDate: string; shipName: string }
  R4_CABIN_NOT_ON_TRIP_SHIP: { cabinNumber: string; shipName: string }
  R5_STRUCTURE_LOCKED: { tripName: string; shipName: string }
  R6_PACKAGE_AGE: { minAge: number; age: number }
  R7_OCCUPANT_NOT_MEMBER: { passengerName: string; groupName: string }
  R8_LOCATION_PRICE_ORDER: {
    location: Location
    typeName: string
    boundLocation: Location
    boundPrice: number
    direction: 'above' | 'below'
  }
  R9_PERMISSION: Record<string, never>
  R10_ACCOUNT_TYPE_MISMATCH: Record<string, never>
  ENT_MIN_AGE: { minAge: number }
  SEG_MIN_TWO: Record<string, never>
  SEG_FIRST_HAS_ARRIVAL: Record<string, never>
  SEG_LAST_HAS_DEPARTURE: Record<string, never>
  SEG_MISSING_ARRIVAL: Record<string, never>
  SEG_MISSING_DEPARTURE: Record<string, never>
  SEG_DEPARTURE_NOT_AFTER_ARRIVAL: Record<string, never>
  SEG_ARRIVAL_NOT_AFTER_PREVIOUS: Record<string, never>
  SEG_SAME_PORT_TWICE: Record<string, never>
}

const LOCATION_LABELS: Record<Location, string> = {
  FORWARD: 'Forward',
  AFTER: 'After',
  LEFT: 'Left',
  RIGHT: 'Right',
}

export function locationLabel(location: Location): string {
  return LOCATION_LABELS[location]
}

const MESSAGES: { [R in RuleId]: (ctx: RuleContexts[R]) => string } = {
  R1_ONE_GROUP_PER_TRIP: (c) => `${c.passengerName} is already in ${c.groupName} on this trip`,
  R2_CABIN_CAPACITY: (c) => {
    const base = `Cabin ${c.cabinNumber} has ${c.bedsUsed} of ${c.numBeds} beds used`
    return c.passengerName ? `${base}. Assign ${c.passengerName} to another cabin or book a larger one.` : base
  },
  R3_TRIP_OVERLAP: (c) => `Overlaps ${c.tripName} (${formatDateRange(c.startDate, c.endDate)}) on ${c.shipName}`,
  R4_CABIN_NOT_ON_TRIP_SHIP: (c) => `Cabin ${c.cabinNumber} isn't on ${c.shipName}, this trip's ship`,
  R5_STRUCTURE_LOCKED: (c) =>
    `Structure locked: ${c.tripName} sails on ${c.shipName}. Cabins, venues and entertainment units can't change once a ship has a trip.`,
  R6_PACKAGE_AGE: (c) => (c.age < 5 ? 'Under 5' : `Needs ${c.minAge}+`),
  R7_OCCUPANT_NOT_MEMBER: (c) => `${c.passengerName} isn't a member of ${c.groupName}`,
  R8_LOCATION_PRICE_ORDER: (c) =>
    `${locationLabel(c.location)} must be ${c.direction} every ${c.typeName} ${locationLabel(c.boundLocation)} price (${formatMoney(c.boundPrice)})`,
  R9_PERMISSION: () => "Your access level doesn't allow this. Ask an admin to change it.",
  R10_ACCOUNT_TYPE_MISMATCH: () => "This account's type doesn't match its record. Ask an admin to fix the account.",
  ENT_MIN_AGE: (c) => `Needs ${c.minAge}+`,
  SEG_MIN_TWO: () => 'Add at least 2 port calls',
  SEG_FIRST_HAS_ARRIVAL: () => 'The first port call has no arrival',
  SEG_LAST_HAS_DEPARTURE: () => 'The last port call has no departure',
  SEG_MISSING_ARRIVAL: () => 'Enter an arrival time',
  SEG_MISSING_DEPARTURE: () => 'Enter a departure time',
  SEG_DEPARTURE_NOT_AFTER_ARRIVAL: () => 'Departure must be after arrival',
  SEG_ARRIVAL_NOT_AFTER_PREVIOUS: () => 'Arrival must be after the previous departure',
  SEG_SAME_PORT_TWICE: () => "A port can't follow itself",
}

/** User-facing text for a rule (DESIGN.md §Copy). */
export function ruleMessage<R extends RuleId>(ruleId: R, ctx: RuleContexts[R]): string {
  return MESSAGES[ruleId](ctx)
}
