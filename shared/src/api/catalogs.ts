import { z } from 'zod'
import { MAX_LEN, PACKAGE_CATEGORIES, PRICING_UNITS } from '../schema/index.ts'
import {
  AT_LEAST_ONE_FIELD,
  atLeastOneField,
  countSchema,
  idParamSchema,
  idSchema,
  moneySchema,
  positiveIntSchema,
  text,
} from './common.ts'

// Global catalogs (S3). Read by all staff; created/updated by ADMIN. No delete (B2).

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional()

// --- Ports ------------------------------------------------------------------

const portFields = {
  portName: text(MAX_LEN['AK_PORT.PORT_NAME']),
  streetAddress: text(MAX_LEN['AK_PORT.STREET_ADDRESS']),
  city: text(MAX_LEN['AK_PORT.CITY']),
  state: optionalText(MAX_LEN['AK_PORT.STATE']),
  country: text(MAX_LEN['AK_PORT.COUNTRY']),
  postalCode: optionalText(MAX_LEN['AK_PORT.POSTAL_CODE']),
  nearestAirportName: text(MAX_LEN['AK_PORT.NEAREST_AIRPORT_NAME']),
  numParkingSpots: countSchema,
}

export const portSchema = z.object({
  portId: idSchema,
  portName: z.string(),
  streetAddress: z.string(),
  city: z.string(),
  state: z.string().nullable(),
  country: z.string(),
  postalCode: z.string().nullable(),
  nearestAirportName: z.string(),
  numParkingSpots: countSchema,
})
export type Port = z.infer<typeof portSchema>
export const portListSchema = z.array(portSchema)
export const portParamsSchema = z.object({ portId: idParamSchema })
export const createPortBodySchema = z.object(portFields)
export type CreatePortBody = z.infer<typeof createPortBodySchema>
export const updatePortBodySchema = z.object(portFields).partial().refine(atLeastOneField, AT_LEAST_ONE_FIELD)
export type UpdatePortBody = z.infer<typeof updatePortBodySchema>

// --- Stateroom types ----------------------------------------------------------

/** DECIMAL(2,1) > 0, e.g. 1.5 bathrooms. */
const bathroomsSchema = z
  .number()
  .positive()
  .max(9.9)
  .refine((v) => Math.abs(Math.round(v * 10) - v * 10) < 1e-6, 'At most 1 decimal place')

const stateroomTypeFields = {
  typeName: text(MAX_LEN['AK_STATEROOM_TYPE.TYPE_NAME']),
  sizeSqft: positiveIntSchema,
  /** Guests aged 5+ the cabin sleeps. */
  numBeds: positiveIntSchema,
  numBathrooms: bathroomsSchema,
  numBalconies: countSchema,
}

export const stateroomTypeSchema = z.object({
  stateroomTypeId: idSchema,
  typeName: z.string(),
  sizeSqft: positiveIntSchema,
  numBeds: positiveIntSchema,
  numBathrooms: z.number().positive(),
  numBalconies: countSchema,
})
export type StateroomType = z.infer<typeof stateroomTypeSchema>
export const stateroomTypeListSchema = z.array(stateroomTypeSchema)
export const stateroomTypeParamsSchema = z.object({ stateroomTypeId: idParamSchema })
export const createStateroomTypeBodySchema = z.object(stateroomTypeFields)
export type CreateStateroomTypeBody = z.infer<typeof createStateroomTypeBodySchema>
export const updateStateroomTypeBodySchema = z
  .object(stateroomTypeFields)
  .partial()
  .refine(atLeastOneField, AT_LEAST_ONE_FIELD)
export type UpdateStateroomTypeBody = z.infer<typeof updateStateroomTypeBodySchema>

// --- Entertainment --------------------------------------------------------------

const entertainmentFields = {
  entertainmentName: text(MAX_LEN['AK_ENTERTAINMENT.ENTERTAINMENT_NAME']),
  /** 0 = free. */
  feeUsd: moneySchema,
  minAge: countSchema.nullable().optional(),
}

export const entertainmentSchema = z.object({
  entertainmentId: idSchema,
  entertainmentName: z.string(),
  feeUsd: moneySchema,
  minAge: countSchema.nullable(),
})
export type Entertainment = z.infer<typeof entertainmentSchema>
export const entertainmentListSchema = z.array(entertainmentSchema)
export const entertainmentParamsSchema = z.object({ entertainmentId: idParamSchema })
export const createEntertainmentBodySchema = z.object(entertainmentFields)
export type CreateEntertainmentBody = z.infer<typeof createEntertainmentBodySchema>
export const updateEntertainmentBodySchema = z
  .object(entertainmentFields)
  .partial()
  .refine(atLeastOneField, AT_LEAST_ONE_FIELD)
export type UpdateEntertainmentBody = z.infer<typeof updateEntertainmentBodySchema>

// --- Packages ---------------------------------------------------------------------

const packageFields = {
  packageName: text(MAX_LEN['AK_PACKAGE.PACKAGE_NAME']),
  packageCategory: z.enum(PACKAGE_CATEGORIES),
  pricingUnit: z.enum(PRICING_UNITS),
  /** Per guest; × nights when PER_NIGHT. */
  priceUsd: moneySchema,
  /** NULL ⇒ general 5+ rule. */
  minAge: countSchema.nullable().optional(),
}

export const packageSchema = z.object({
  packageId: idSchema,
  packageName: z.string(),
  packageCategory: z.enum(PACKAGE_CATEGORIES),
  pricingUnit: z.enum(PRICING_UNITS),
  priceUsd: moneySchema,
  minAge: countSchema.nullable(),
})
export type Package = z.infer<typeof packageSchema>
export const packageListSchema = z.array(packageSchema)
export const packageParamsSchema = z.object({ packageId: idParamSchema })
export const createPackageBodySchema = z.object(packageFields)
export type CreatePackageBody = z.infer<typeof createPackageBodySchema>
export const updatePackageBodySchema = z
  .object(packageFields)
  .partial()
  .refine(atLeastOneField, AT_LEAST_ONE_FIELD)
export type UpdatePackageBody = z.infer<typeof updatePackageBodySchema>
