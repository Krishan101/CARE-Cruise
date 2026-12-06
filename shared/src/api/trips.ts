import { z } from 'zod'
import { MAX_LEN } from '../schema/index.ts'
import { countSchema, dateTimeSchema, idParamSchema, idSchema, positiveIntSchema, text } from './common.ts'

// Trips + itinerary (S5). Read by all staff (B read-only, DESIGN decision 3); written by A, TB.

export const tripParamsSchema = z.object({ tripId: idParamSchema })
export type TripParams = z.infer<typeof tripParamsSchema>

/** Derived from segments vs today (ship-local). */
export const TRIP_STATUSES = ['UPCOMING', 'SAILING', 'COMPLETED'] as const
export type TripStatus = (typeof TRIP_STATUSES)[number]

/** Derived trip summary (handoff §8) — never stored. */
export const tripSummarySchema = z.object({
  startPortId: idSchema,
  startPortName: z.string(),
  endPortId: idSchema,
  endPortName: z.string(),
  /** First segment's departure. */
  startDateTime: dateTimeSchema,
  /** Last segment's arrival. */
  endDateTime: dateTimeSchema,
  nights: countSchema,
  status: z.enum(TRIP_STATUSES),
})
export type TripSummary = z.infer<typeof tripSummarySchema>

export const segmentSchema = z.object({
  segmentSequence: positiveIntSchema,
  portId: idSchema,
  portName: z.string(),
  /** Null on the first segment (embarkation). */
  arrivalDateTime: dateTimeSchema.nullable(),
  /** Null on the last segment (disembarkation). */
  departureDateTime: dateTimeSchema.nullable(),
})
export type Segment = z.infer<typeof segmentSchema>

export const tripListItemSchema = z.object({
  tripId: idSchema,
  tripName: z.string(),
  shipId: idSchema,
  shipName: z.string(),
  /** Null until the trip has a valid itinerary. */
  summary: tripSummarySchema.nullable(),
  groupCount: countSchema,
  cabinsBooked: countSchema,
  cabinsOffered: countSchema,
})
export type TripListItem = z.infer<typeof tripListItemSchema>
export const tripListSchema = z.array(tripListItemSchema)

export const tripDetailSchema = tripListItemSchema.extend({
  segments: z.array(segmentSchema),
})
export type TripDetail = z.infer<typeof tripDetailSchema>

// POST /api/trips — creating a trip locks its ship's structure (R5).
export const createTripBodySchema = z.object({
  tripName: text(MAX_LEN['AK_TRIP.TRIP_NAME']),
  shipId: idSchema,
})
export type CreateTripBody = z.infer<typeof createTripBodySchema>

// PATCH /api/trips/:tripId
export const updateTripBodySchema = z.object({
  tripName: text(MAX_LEN['AK_TRIP.TRIP_NAME']),
})
export type UpdateTripBody = z.infer<typeof updateTripBodySchema>

// PUT /api/trips/:tripId/segments — replaces the whole ordered list atomically.
// Sequence = array order (1-based). Overlap with another trip on the same ship is checked
// on the server and returns RULE_VIOLATION R3 with the conflicting trip named in `message`.
export const segmentInputSchema = z.object({
  portId: idSchema,
  arrivalDateTime: dateTimeSchema.nullable(),
  departureDateTime: dateTimeSchema.nullable(),
})
export type SegmentInput = z.infer<typeof segmentInputSchema>

export const replaceSegmentsBodySchema = z
  .object({ segments: z.array(segmentInputSchema).min(2, 'An itinerary needs at least 2 port calls') })
  .superRefine(({ segments }, ctx) => {
    const last = segments.length - 1
    segments.forEach((s, i) => {
      const at = (field: string) => ['segments', i, field]
      if (i === 0 && s.arrivalDateTime !== null)
        ctx.addIssue({ code: 'custom', message: 'The first port call has no arrival', path: at('arrivalDateTime') })
      if (i > 0 && s.arrivalDateTime === null)
        ctx.addIssue({ code: 'custom', message: 'Arrival is required', path: at('arrivalDateTime') })
      if (i === last && s.departureDateTime !== null)
        ctx.addIssue({ code: 'custom', message: 'The last port call has no departure', path: at('departureDateTime') })
      if (i < last && s.departureDateTime === null)
        ctx.addIssue({ code: 'custom', message: 'Departure is required', path: at('departureDateTime') })
      // Ship-local ISO strings compare correctly as text.
      if (s.arrivalDateTime && s.departureDateTime && s.departureDateTime <= s.arrivalDateTime)
        ctx.addIssue({ code: 'custom', message: 'Departure must be after arrival', path: at('departureDateTime') })
      const prev = segments[i - 1]
      if (prev) {
        if (prev.departureDateTime && s.arrivalDateTime && s.arrivalDateTime <= prev.departureDateTime)
          ctx.addIssue({
            code: 'custom',
            message: 'Arrival must be after the previous departure',
            path: at('arrivalDateTime'),
          })
        if (prev.portId === s.portId)
          ctx.addIssue({ code: 'custom', message: 'A port cannot follow itself', path: at('portId') })
      }
    })
  })
export type ReplaceSegmentsBody = z.infer<typeof replaceSegmentsBodySchema>
