import { z } from 'zod'
import { GENDERS, MAX_LEN } from '../schema/index.ts'
import {
  AT_LEAST_ONE_FIELD,
  atLeastOneField,
  countSchema,
  dateSchema,
  dateTimeSchema,
  emailSchema,
  groupRefSchema,
  idParamSchema,
  idSchema,
  phoneSchema,
  text,
} from './common.ts'
import { tripSummarySchema } from './trips.ts'

// Passenger directory (S7, all staff). Email and phone are unique: a duplicate on create or
// update returns CONFLICT with `field` ('email' | 'phone') and `existingId`.

export const passengerParamsSchema = z.object({ passengerId: idParamSchema })
export type PassengerParams = z.infer<typeof passengerParamsSchema>

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional()

export const passengerFields = {
  firstName: text(MAX_LEN['AK_PASSENGER.FIRST_NAME']),
  lastName: text(MAX_LEN['AK_PASSENGER.LAST_NAME']),
  dateOfBirth: dateSchema,
  gender: z.enum(GENDERS),
  nationality: text(MAX_LEN['AK_PASSENGER.NATIONALITY']),
  email: emailSchema,
  phone: phoneSchema,
  streetAddress: text(MAX_LEN['AK_PASSENGER.STREET_ADDRESS']),
  city: text(MAX_LEN['AK_PASSENGER.CITY']),
  state: optionalText(MAX_LEN['AK_PASSENGER.STATE']),
  country: text(MAX_LEN['AK_PASSENGER.COUNTRY']),
  postalCode: optionalText(MAX_LEN['AK_PASSENGER.POSTAL_CODE']),
}

export const passengerSchema = z.object({
  passengerId: idSchema,
  firstName: z.string(),
  lastName: z.string(),
  fullName: z.string(),
  dateOfBirth: dateSchema,
  /** Age today (derived). */
  age: countSchema,
  gender: z.enum(GENDERS),
  nationality: z.string(),
  email: z.string(),
  phone: z.string(),
  streetAddress: z.string(),
  city: z.string(),
  state: z.string().nullable(),
  country: z.string(),
  postalCode: z.string().nullable(),
})
export type Passenger = z.infer<typeof passengerSchema>

// GET /api/passengers?email=|phone=|q=[&tripId=]
export const passengerSearchQuerySchema = z
  .object({
    /** Exact match. */
    email: z.string().trim().min(1).optional(),
    /** Exact match. */
    phone: z.string().trim().min(1).optional(),
    /** Name contains (secondary filter). */
    q: z.string().trim().min(1).max(100).optional(),
    /** When set, each result reports its group on this trip (R1 hint for "Add member"). */
    tripId: idParamSchema.optional(),
  })
  .refine((v) => v.email !== undefined || v.phone !== undefined || v.q !== undefined, 'Give an email, phone or name')
export type PassengerSearchQuery = z.infer<typeof passengerSearchQuerySchema>

export const passengerSearchResultSchema = passengerSchema.extend({
  /** Only when `tripId` was given: the group this passenger is already in on that trip. */
  groupOnTrip: groupRefSchema.nullable().optional(),
})
export type PassengerSearchResult = z.infer<typeof passengerSearchResultSchema>
export const passengerSearchResponseSchema = z.array(passengerSearchResultSchema)

export const portalAccountSchema = z.object({
  accountId: idSchema,
  /** = passenger email. */
  username: z.string(),
  isActive: z.boolean(),
  mustChangePassword: z.boolean(),
  createdDate: dateTimeSchema,
})
export type PortalAccount = z.infer<typeof portalAccountSchema>

export const passengerGroupHistorySchema = z.object({
  groupId: idSchema,
  groupName: z.string(),
  tripId: idSchema,
  tripName: z.string(),
  tripSummary: tripSummarySchema.nullable(),
  isLead: z.boolean(),
})
export type PassengerGroupHistory = z.infer<typeof passengerGroupHistorySchema>

export const passengerDetailSchema = passengerSchema.extend({
  groups: z.array(passengerGroupHistorySchema),
  /** Null when no portal account exists yet. */
  portalAccount: portalAccountSchema.nullable(),
})
export type PassengerDetail = z.infer<typeof passengerDetailSchema>

// POST /api/passengers
export const createPassengerBodySchema = z.object(passengerFields)
export type CreatePassengerBody = z.infer<typeof createPassengerBodySchema>

// PATCH /api/passengers/:passengerId — an email change also updates the portal username.
export const updatePassengerBodySchema = z
  .object(passengerFields)
  .partial()
  .refine(atLeastOneField, AT_LEAST_ONE_FIELD)
export type UpdatePassengerBody = z.infer<typeof updatePassengerBodySchema>

// POST /api/passengers/:passengerId/account — no body. USERNAME = email, password from DOB,
// MUST_CHANGE_PASSWORD='T'. CONFLICT if one exists.

// PATCH /api/passengers/:passengerId/account
export const setPortalAccountActiveBodySchema = z.object({ isActive: z.boolean() })
export type SetPortalAccountActiveBody = z.infer<typeof setPortalAccountActiveBodySchema>
