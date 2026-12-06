import { z } from 'zod'
import { LOCATIONS } from '../schema/index.ts'
import {
  countSchema,
  groupRefSchema,
  idParamSchema,
  idSchema,
  moneySchema,
  positiveIntSchema,
  positiveMoneySchema,
} from './common.ts'

// Trip cabin pricing (S6, A + TB). Rows are AK_TRIP_STATEROOM. Saved rows can't be
// un-offered (B2), so there is no un-offer input. R4: only the trip's ship's cabins.
// R8 (per stateroom type on the trip) violations return RULE_VIOLATION R8.

export const pricingCabinParamsSchema = z.object({ tripId: idParamSchema, stateroomId: idParamSchema })
export type PricingCabinParams = z.infer<typeof pricingCabinParamsSchema>

/** One row per cabin of the trip's ship, offered or not. */
export const pricingRowSchema = z.object({
  stateroomId: idSchema,
  deckNumber: positiveIntSchema,
  cabinNumber: z.string(),
  stateroomTypeId: idSchema,
  typeName: z.string(),
  location: z.enum(LOCATIONS),
  /** True when an AK_TRIP_STATEROOM row exists. */
  offered: z.boolean(),
  pricePerNightUsd: moneySchema.nullable(),
  extraPricePerPaxNightUsd: moneySchema.nullable(),
  bookedBy: groupRefSchema.nullable(),
})
export type PricingRow = z.infer<typeof pricingRowSchema>
export const pricingListSchema = z.array(pricingRowSchema)

// PUT /api/trips/:tripId/pricing/:stateroomId — upsert; offers the cabin if not yet offered.
export const upsertPriceBodySchema = z.object({
  pricePerNightUsd: moneySchema,
  extraPricePerPaxNightUsd: moneySchema.nullable(),
})
export type UpsertPriceBody = z.infer<typeof upsertPriceBodySchema>

// POST /api/trips/:tripId/pricing/suggest — Forward base + step per type, ascending by location.
export const applySuggestionBodySchema = z
  .object({
    scope: z.enum(['unpriced', 'selected']),
    /** Required (non-empty) when scope is 'selected'. */
    stateroomIds: z.array(idSchema).optional(),
    perType: z
      .array(
        z.object({
          stateroomTypeId: idSchema,
          /** FORWARD price per night. */
          base: moneySchema,
          /** Added per location step (AFTER = base+step, …). > 0 keeps R8 strict. */
          step: positiveMoneySchema,
        }),
      )
      .min(1),
  })
  .refine((b) => b.scope !== 'selected' || (b.stateroomIds?.length ?? 0) > 0, {
    message: 'Select at least one cabin',
    path: ['stateroomIds'],
  })
  .refine((b) => new Set(b.perType.map((p) => p.stateroomTypeId)).size === b.perType.length, {
    message: 'Each stateroom type appears once',
    path: ['perType'],
  })
export type ApplySuggestionBody = z.infer<typeof applySuggestionBodySchema>

export const applySuggestionResponseSchema = z.object({
  /** Number of cabins priced (and offered) by this call. */
  applied: countSchema,
  cabins: pricingListSchema,
})
export type ApplySuggestionResponse = z.infer<typeof applySuggestionResponseSchema>
