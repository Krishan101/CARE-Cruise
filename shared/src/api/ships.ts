import { z } from 'zod'
import { LOCATIONS, MAX_LEN, RESTAURANT_CATEGORIES } from '../schema/index.ts'
import { countSchema, idParamSchema, idSchema, positiveIntSchema, text, timeSchema } from './common.ts'

// Ships + structure (S4, ADMIN). Any structure mutation on a ship that has a trip
// returns STRUCTURE_LOCKED (R5). No delete (B2).

export const shipParamsSchema = z.object({ shipId: idParamSchema })
export type ShipParams = z.infer<typeof shipParamsSchema>

export const shipSchema = z.object({
  shipId: idSchema,
  shipName: z.string(),
  cabinCount: countSchema,
  restaurantCount: countSchema,
  entertainmentUnitCount: countSchema,
  tripCount: countSchema,
  /** True once any trip references the ship (R5). */
  locked: z.boolean(),
  /** The (earliest) trip that locked it; null when not locked. */
  lockedByTrip: z.object({ tripId: idSchema, tripName: z.string() }).nullable(),
})
export type Ship = z.infer<typeof shipSchema>
export const shipListSchema = z.array(shipSchema)

// --- Cabins (AK_STATEROOM) ---------------------------------------------------------

const cabinFields = {
  deckNumber: positiveIntSchema,
  cabinNumber: text(MAX_LEN['AK_STATEROOM.CABIN_NUMBER']),
  stateroomTypeId: idSchema,
  location: z.enum(LOCATIONS),
}

export const cabinSchema = z.object({
  stateroomId: idSchema,
  shipId: idSchema,
  deckNumber: positiveIntSchema,
  cabinNumber: z.string(),
  stateroomTypeId: idSchema,
  typeName: z.string(),
  location: z.enum(LOCATIONS),
})
export type Cabin = z.infer<typeof cabinSchema>
export const cabinListSchema = z.array(cabinSchema)

export const cabinDraftSchema = z.object(cabinFields)
export type CabinDraft = z.infer<typeof cabinDraftSchema>

// --- Entertainment units (AK_ENTERTAINMENT_UNIT) ------------------------------------

export const entertainmentUnitSchema = z.object({
  entertainmentId: idSchema,
  entertainmentName: z.string(),
  unitSeq: positiveIntSchema,
  floorNumber: positiveIntSchema,
})
export type EntertainmentUnit = z.infer<typeof entertainmentUnitSchema>
export const entertainmentUnitListSchema = z.array(entertainmentUnitSchema)

/** New unit: the server assigns the next UNIT_SEQ for that entertainment on the ship. */
export const entertainmentUnitDraftSchema = z.object({
  entertainmentId: idSchema,
  floorNumber: positiveIntSchema,
})
export type EntertainmentUnitDraft = z.infer<typeof entertainmentUnitDraftSchema>

// --- Restaurants (AK_RESTAURANT) -----------------------------------------------------

const restaurantBase = z.object({
  restaurantName: text(MAX_LEN['AK_RESTAURANT.RESTAURANT_NAME']),
  category: z.enum(RESTAURANT_CATEGORIES),
  /** Specialty restaurants only. */
  cuisine: z.string().trim().max(MAX_LEN['AK_RESTAURANT.CUISINE']).nullable(),
  floorNumber: positiveIntSchema,
  /** 24h venue = 00:00:00–23:59:59. */
  openTime: timeSchema,
  closeTime: timeSchema,
  servesDesc: z.string().trim().max(MAX_LEN['AK_RESTAURANT.SERVES_DESC']).nullable(),
})

const cuisineOnlyForSpecialty = {
  check: (r: { category: string; cuisine: string | null }) => r.category === 'SPECIALTY' || r.cuisine === null,
  params: { message: 'Cuisine is only set for specialty restaurants', path: ['cuisine'] },
}

export const restaurantDraftSchema = restaurantBase.refine(
  cuisineOnlyForSpecialty.check,
  cuisineOnlyForSpecialty.params,
)
export type RestaurantDraft = z.infer<typeof restaurantDraftSchema>

export const restaurantSchema = restaurantBase.extend({
  restaurantId: idSchema,
  shipId: idSchema,
  restaurantName: z.string(),
  cuisine: z.string().nullable(),
  servesDesc: z.string().nullable(),
})
export type Restaurant = z.infer<typeof restaurantSchema>
export const restaurantListSchema = z.array(restaurantSchema)

// --- Default layout template (A1, editable starting point) ----------------------------

export const defaultLayoutSchema = z.object({
  cabins: z.array(cabinDraftSchema),
  entertainmentUnits: z.array(entertainmentUnitDraftSchema),
  restaurants: z.array(restaurantDraftSchema),
})
export type DefaultLayout = z.infer<typeof defaultLayoutSchema>

// --- Ship create ------------------------------------------------------------------------

// POST /api/ships
export const createShipBodySchema = z.object({
  shipName: text(MAX_LEN['AK_SHIP.SHIP_NAME']),
  /**
   * W3: the server does NOT write structure here. When true, the response carries the
   * default layout as `draft` so the client opens the ship with it pre-loaded; the admin
   * reviews it and saves through the batch endpoints.
   */
  fromDefaultLayout: z.boolean(),
})
export type CreateShipBody = z.infer<typeof createShipBodySchema>

export const createShipResponseSchema = z.object({
  ship: shipSchema,
  draft: defaultLayoutSchema.nullable(),
})
export type CreateShipResponse = z.infer<typeof createShipResponseSchema>

// --- Batch save (draft model: nothing written unless every row is valid) ------------

export const rowErrorSchema = z.object({
  section: z.enum(['create', 'update']),
  /** Index into the request's `create` or `update` array. */
  index: countSchema,
  code: z.enum(['VALIDATION', 'RULE_VIOLATION', 'CONFLICT']),
  rule: z.string().optional(),
  field: z.string().optional(),
  /** e.g. "Cabin 801 is already on this ship" (code CONFLICT, field cabinNumber). */
  message: z.string(),
})
export type RowError = z.infer<typeof rowErrorSchema>

/**
 * Batch-save outcome. `saved:false` means nothing was written and `rowErrors` says why.
 * A locked ship returns the STRUCTURE_LOCKED error instead.
 */
const batchResult = <T extends z.ZodType>(row: T) =>
  z.discriminatedUnion('saved', [
    z.object({ saved: z.literal(true), rows: z.array(row) }),
    z.object({ saved: z.literal(false), rowErrors: z.array(rowErrorSchema).min(1) }),
  ])

// POST /api/ships/:shipId/cabins/batch
export const saveCabinsBodySchema = z
  .object({
    create: z.array(cabinDraftSchema),
    update: z.array(cabinDraftSchema.extend({ stateroomId: idSchema })),
  })
  .refine((b) => b.create.length + b.update.length > 0, 'Nothing to save')
export type SaveCabinsBody = z.infer<typeof saveCabinsBodySchema>
export const saveCabinsResponseSchema = batchResult(cabinSchema)
export type SaveCabinsResponse = z.infer<typeof saveCabinsResponseSchema>

// POST /api/ships/:shipId/entertainment-units/batch
export const saveEntertainmentUnitsBodySchema = z
  .object({
    create: z.array(entertainmentUnitDraftSchema),
    update: z.array(entertainmentUnitDraftSchema.extend({ unitSeq: positiveIntSchema })),
  })
  .refine((b) => b.create.length + b.update.length > 0, 'Nothing to save')
export type SaveEntertainmentUnitsBody = z.infer<typeof saveEntertainmentUnitsBodySchema>
export const saveEntertainmentUnitsResponseSchema = batchResult(entertainmentUnitSchema)
export type SaveEntertainmentUnitsResponse = z.infer<typeof saveEntertainmentUnitsResponseSchema>

// POST /api/ships/:shipId/restaurants/batch
export const saveRestaurantsBodySchema = z
  .object({
    create: z.array(restaurantDraftSchema),
    update: z.array(
      restaurantBase
        .extend({ restaurantId: idSchema })
        .refine(cuisineOnlyForSpecialty.check, cuisineOnlyForSpecialty.params),
    ),
  })
  .refine((b) => b.create.length + b.update.length > 0, 'Nothing to save')
export type SaveRestaurantsBody = z.infer<typeof saveRestaurantsBodySchema>
export const saveRestaurantsResponseSchema = batchResult(restaurantSchema)
export type SaveRestaurantsResponse = z.infer<typeof saveRestaurantsResponseSchema>
