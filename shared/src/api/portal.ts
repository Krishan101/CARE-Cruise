import { z } from 'zod'
import { MAX_LEN, PACKAGE_CATEGORIES, PRICING_UNITS, RESTAURANT_CATEGORIES } from '../schema/index.ts'
import {
  AT_LEAST_ONE_FIELD,
  atLeastOneField,
  countSchema,
  dateTimeSchema,
  idSchema,
  moneySchema,
  passengerRefSchema,
  positiveIntSchema,
  timeSchema,
} from './common.ts'
import { groupBalanceSchema, groupStatementSchema } from './statements.ts'
import { passengerFields, passengerSchema } from './passengers.ts'
import { paymentSchema } from './groups.ts'
import { segmentSchema, tripSummarySchema } from './trips.ts'

// Passenger portal (S13, PASSENGER only). Every endpoint is scoped to the signed-in
// passenger; a :tripId they have no group on returns 403. Password change reuses
// POST /api/auth/change-password.

// --- GET /api/portal/trips ----------------------------------------------------------

export const portalTripListItemSchema = z.object({
  tripId: idSchema,
  tripName: z.string(),
  shipName: z.string(),
  summary: tripSummarySchema.nullable(),
  groupId: idSchema,
  groupName: z.string(),
})
export type PortalTripListItem = z.infer<typeof portalTripListItemSchema>
export const portalTripListSchema = z.array(portalTripListItemSchema)

// --- Shared pieces ----------------------------------------------------------------------

export const portalPackageSchema = z.object({
  packageId: idSchema,
  packageName: z.string(),
  packageCategory: z.enum(PACKAGE_CATEGORIES),
  pricingUnit: z.enum(PRICING_UNITS),
  chargeUsd: moneySchema,
})
export type PortalPackage = z.infer<typeof portalPackageSchema>

/** Where the ship is at a reservation time, worked out from the itinerary. */
export const shipWhereaboutsSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('PORT'), portName: z.string() }),
  z.object({ kind: z.literal('AT_SEA'), fromPortName: z.string(), toPortName: z.string() }),
])
export type ShipWhereabouts = z.infer<typeof shipWhereaboutsSchema>

export const portalReservationSchema = z.object({
  reservationId: idSchema,
  entertainmentName: z.string(),
  reservationDateTime: dateTimeSchema.nullable(),
  feeUsd: moneySchema,
  /** Null when the reservation has no time or falls outside the itinerary. */
  where: shipWhereaboutsSchema.nullable(),
})
export type PortalReservation = z.infer<typeof portalReservationSchema>

// --- GET /api/portal/trips/:tripId (W5 overview) ----------------------------------------

export const portalTripOverviewSchema = z.object({
  trip: z.object({
    tripId: idSchema,
    tripName: z.string(),
    shipName: z.string(),
    summary: tripSummarySchema.nullable(),
    portCallCount: countSchema,
  }),
  /** Null → "Cabin not assigned yet". */
  cabin: z
    .object({
      stateroomId: idSchema,
      cabinNumber: z.string(),
      deckNumber: positiveIntSchema,
      typeName: z.string(),
    })
    .nullable(),
  cabinMates: z.array(passengerRefSchema),
  group: z.object({
    groupId: idSchema,
    groupName: z.string(),
    lead: passengerRefSchema.nullable(),
  }),
  /** Whole-group balance (DESIGN decision 4) plus total paid so far. */
  balance: groupBalanceSchema.extend({ paid: moneySchema }),
  myPackages: z.array(portalPackageSchema),
  /** Next 3 by time. */
  upcomingReservations: z.array(portalReservationSchema).max(3),
})
export type PortalTripOverview = z.infer<typeof portalTripOverviewSchema>

// --- GET /api/portal/trips/:tripId/itinerary ---------------------------------------------

export const portalItinerarySchema = z.object({
  summary: tripSummarySchema.nullable(),
  segments: z.array(segmentSchema),
})
export type PortalItinerary = z.infer<typeof portalItinerarySchema>

// --- GET /api/portal/trips/:tripId/dining -------------------------------------------------

export const portalRestaurantSchema = z.object({
  restaurantId: idSchema,
  restaurantName: z.string(),
  category: z.enum(RESTAURANT_CATEGORIES),
  cuisine: z.string().nullable(),
  floorNumber: positiveIntSchema,
  openTime: timeSchema,
  closeTime: timeSchema,
  servesDesc: z.string().nullable(),
  /** Access derived from this passenger's packages. */
  included: z.boolean(),
  /** Package names that grant access; empty when not included. */
  includedBy: z.array(z.string()),
})
export type PortalRestaurant = z.infer<typeof portalRestaurantSchema>

export const portalDiningSchema = z.object({
  myPackages: z.array(portalPackageSchema),
  restaurants: z.array(portalRestaurantSchema),
})
export type PortalDining = z.infer<typeof portalDiningSchema>

// --- GET /api/portal/trips/:tripId/activities ----------------------------------------------

export const portalActivitiesSchema = z.array(portalReservationSchema)

// --- GET /api/portal/trips/:tripId/statement (whole group) -----------------------------------

export const portalStatementSchema = z.object({
  statement: groupStatementSchema,
  payments: z.array(paymentSchema),
})
export type PortalStatement = z.infer<typeof portalStatementSchema>

// --- Profile: GET / PATCH /api/portal/profile ---------------------------------------------------

export const portalProfileSchema = passengerSchema.extend({
  /** Login username (= email). */
  username: z.string(),
})
export type PortalProfile = z.infer<typeof portalProfileSchema>

/** Contact details only. Changing email also changes the login username (same transaction). */
export const updatePortalProfileBodySchema = z
  .object({
    email: passengerFields.email,
    phone: passengerFields.phone,
    streetAddress: passengerFields.streetAddress,
    city: passengerFields.city,
    state: z.string().trim().max(MAX_LEN['AK_PASSENGER.STATE']).nullable(),
    country: passengerFields.country,
    postalCode: z.string().trim().max(MAX_LEN['AK_PASSENGER.POSTAL_CODE']).nullable(),
  })
  .partial()
  .refine(atLeastOneField, AT_LEAST_ONE_FIELD)
export type UpdatePortalProfileBody = z.infer<typeof updatePortalProfileBodySchema>
