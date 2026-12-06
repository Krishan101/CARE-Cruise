import { z } from 'zod'
import { LOCATIONS } from '../schema/index.ts'
import { groupRefSchema, idSchema, moneySchema, positiveIntSchema } from './common.ts'

// Cabin booking + occupancy (S9, all staff). Mutations return GroupWorkspace.

// GET /api/groups/:groupId/available-cabins — the trip's priced cabins that are unbooked,
// plus those booked by another group (bookedBy set → shown disabled). Own cabins excluded.
export const availableCabinSchema = z.object({
  stateroomId: idSchema,
  cabinNumber: z.string(),
  deckNumber: positiveIntSchema,
  stateroomTypeId: idSchema,
  typeName: z.string(),
  location: z.enum(LOCATIONS),
  numBeds: positiveIntSchema,
  pricePerNightUsd: moneySchema,
  extraPricePerPaxNightUsd: moneySchema.nullable(),
  /** Null = available. */
  bookedBy: groupRefSchema.nullable(),
})
export type AvailableCabin = z.infer<typeof availableCabinSchema>
export const availableCabinListSchema = z.array(availableCabinSchema)

const uniqueIds = (ids: number[]) => new Set(ids).size === ids.length

// POST /api/groups/:groupId/cabins — R4 (trip's ship, priced). A cabin taken meanwhile → CONFLICT.
export const bookCabinsBodySchema = z.object({
  stateroomIds: z.array(idSchema).min(1).refine(uniqueIds, 'Each cabin once'),
})
export type BookCabinsBody = z.infer<typeof bookCabinsBodySchema>

// PUT /api/groups/:groupId/occupancy — sets the cabin for each listed member
// (null = not assigned). R7: member of this group, cabin booked by this group. R2: beds.
export const setOccupancyBodySchema = z.object({
  assignments: z
    .array(z.object({ passengerId: idSchema, stateroomId: idSchema.nullable() }))
    .min(1)
    .refine((a) => uniqueIds(a.map((x) => x.passengerId)), 'Each member once'),
})
export type SetOccupancyBody = z.infer<typeof setOccupancyBodySchema>
