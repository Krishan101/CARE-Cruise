import { z } from 'zod'
import { LOCATIONS } from '../schema/index.ts'
import { countSchema, groupRefSchema, idSchema, positiveIntSchema } from './common.ts'

// Trip manifest (S9, all staff, read-only): GET /api/trips/:tripId/manifest

export const manifestOccupantSchema = z.object({
  passengerId: idSchema,
  fullName: z.string(),
  /** Age at trip start. */
  age: countSchema,
  /** False for under-5s ("under 5, no bed"). */
  countsTowardBeds: z.boolean(),
})
export type ManifestOccupant = z.infer<typeof manifestOccupantSchema>

/** One row per priced (offered) cabin on the trip. */
export const manifestRowSchema = z.object({
  stateroomId: idSchema,
  deckNumber: positiveIntSchema,
  cabinNumber: z.string(),
  stateroomTypeId: idSchema,
  typeName: z.string(),
  location: z.enum(LOCATIONS),
  bookedBy: groupRefSchema.nullable(),
  occupants: z.array(manifestOccupantSchema),
  bedsUsed: countSchema,
  numBeds: positiveIntSchema,
})
export type ManifestRow = z.infer<typeof manifestRowSchema>
export const manifestSchema = z.array(manifestRowSchema)
