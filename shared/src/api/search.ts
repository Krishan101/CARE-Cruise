import { z } from 'zod'
import { groupRefSchema, idParamSchema, idSchema, positiveIntSchema } from './common.ts'
import { tripSummarySchema } from './trips.ts'

// Global search for Ctrl+K (S14, all staff): GET /api/search?q=[&tripId=]
// Results only ever cover booking-desk entities (passengers, groups, trips, trip cabins),
// so BOOKINGS_ONLY never receives admin entities (ships, staff accounts, catalogs).
// Cabin hits are trip cabins (link to the manifest), never ship structure.

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(100),
  /** Narrow cabin hits to one trip (the current trip in the switcher). */
  tripId: idParamSchema.optional(),
})
export type SearchQuery = z.infer<typeof searchQuerySchema>

export const searchResultsSchema = z.object({
  passengers: z.array(
    z.object({
      passengerId: idSchema,
      fullName: z.string(),
      email: z.string(),
      phone: z.string(),
    }),
  ),
  groups: z.array(
    z.object({
      groupId: idSchema,
      groupName: z.string(),
      tripId: idSchema,
      tripName: z.string(),
    }),
  ),
  trips: z.array(
    z.object({
      tripId: idSchema,
      tripName: z.string(),
      shipName: z.string(),
      summary: tripSummarySchema.nullable(),
    }),
  ),
  cabins: z.array(
    z.object({
      tripId: idSchema,
      tripName: z.string(),
      stateroomId: idSchema,
      cabinNumber: z.string(),
      deckNumber: positiveIntSchema,
      typeName: z.string(),
      bookedBy: groupRefSchema.nullable(),
    }),
  ),
})
export type SearchResults = z.infer<typeof searchResultsSchema>
