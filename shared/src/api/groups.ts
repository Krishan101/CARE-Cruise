import { z } from 'zod'
import { LOCATIONS, MAX_LEN, PACKAGE_CATEGORIES, PAYMENT_METHODS, PRICING_UNITS } from '../schema/index.ts'
import {
  AT_LEAST_ONE_FIELD,
  atLeastOneField,
  countSchema,
  dateSchema,
  dateTimeSchema,
  idParamSchema,
  idSchema,
  moneySchema,
  passengerRefSchema,
  positiveIntSchema,
  positiveMoneySchema,
  text,
} from './common.ts'
import { groupBalanceSchema, groupStatementSchema } from './statements.ts'
import { tripSummarySchema } from './trips.ts'

// Groups (S8) and the group workspace read model shared by S8–S12.
// Every workspace mutation (members, lead, bookings, occupancy, packages, reservations,
// payments) returns the fresh GroupWorkspace so the header balance stays live.

export const groupParamsSchema = z.object({ groupId: idParamSchema })
export type GroupParams = z.infer<typeof groupParamsSchema>

const groupTypeSchema = z.string().trim().max(MAX_LEN['AK_GUEST_GROUP.GROUP_TYPE']).nullable()

// --- List (GET /api/trips/:tripId/groups) -------------------------------------------

export const groupListItemSchema = z.object({
  groupId: idSchema,
  tripId: idSchema,
  groupName: z.string(),
  groupType: z.string().nullable(),
  lead: passengerRefSchema.nullable(),
  memberCount: countSchema,
  cabinCount: countSchema,
  balance: groupBalanceSchema,
})
export type GroupListItem = z.infer<typeof groupListItemSchema>
export const groupListSchema = z.array(groupListItemSchema)

// --- Workspace (GET /api/groups/:groupId) ---------------------------------------------

export const workspaceMemberSchema = z.object({
  passengerId: idSchema,
  firstName: z.string(),
  lastName: z.string(),
  fullName: z.string(),
  dateOfBirth: dateSchema,
  /** Age at trip start (eligibility and bed counting use this date). */
  age: countSchema,
  isLead: z.boolean(),
  email: z.string(),
  phone: z.string(),
  stateroomId: idSchema.nullable(),
  cabinNumber: z.string().nullable(),
})
export type WorkspaceMember = z.infer<typeof workspaceMemberSchema>

export const workspaceCabinSchema = z.object({
  stateroomId: idSchema,
  cabinNumber: z.string(),
  deckNumber: positiveIntSchema,
  stateroomTypeId: idSchema,
  typeName: z.string(),
  location: z.enum(LOCATIONS),
  numBeds: positiveIntSchema,
  /** Occupants aged 5+ (R2). */
  bedsUsed: countSchema,
  pricePerNightUsd: moneySchema,
  extraPricePerPaxNightUsd: moneySchema.nullable(),
  nights: countSchema,
  /** Base price × nights (surcharges appear as their own statement line). */
  totalUsd: moneySchema,
  bookingDate: dateSchema,
})
export type WorkspaceCabin = z.infer<typeof workspaceCabinSchema>

export const occupancyRowSchema = z.object({
  passengerId: idSchema,
  fullName: z.string(),
  age: countSchema,
  /** False for under-5s. */
  countsTowardBeds: z.boolean(),
  stateroomId: idSchema.nullable(),
})
export type OccupancyRow = z.infer<typeof occupancyRowSchema>

export const packageColumnSchema = z.object({
  packageId: idSchema,
  packageName: z.string(),
  packageCategory: z.enum(PACKAGE_CATEGORIES),
  pricingUnit: z.enum(PRICING_UNITS),
  priceUsd: moneySchema,
  minAge: countSchema.nullable(),
  /** PER_NIGHT: price × nights; PER_TRIP: price. */
  chargePerGuestUsd: moneySchema,
})
export type PackageColumn = z.infer<typeof packageColumnSchema>

export const packageCellSchema = z.object({
  packageId: idSchema,
  purchased: z.boolean(),
  purchaseDate: dateSchema.nullable(),
  /** Age eligibility at trip start (R6, MIN_AGE). */
  eligible: z.boolean(),
  /** Why not eligible, e.g. "under 5", "needs 21+"; null when eligible. */
  reason: z.string().nullable(),
})
export type PackageCell = z.infer<typeof packageCellSchema>

export const packageGridRowSchema = z.object({
  passengerId: idSchema,
  fullName: z.string(),
  age: countSchema,
  cells: z.array(packageCellSchema),
  /** Σ charges of purchased packages for this member. */
  totalUsd: moneySchema,
})
export type PackageGridRow = z.infer<typeof packageGridRowSchema>

export const packageGridSchema = z.object({
  columns: z.array(packageColumnSchema),
  rows: z.array(packageGridRowSchema),
})
export type PackageGrid = z.infer<typeof packageGridSchema>

export const workspaceReservationSchema = z.object({
  reservationId: idSchema,
  entertainmentId: idSchema,
  entertainmentName: z.string(),
  minAge: countSchema.nullable(),
  reservationDateTime: dateTimeSchema.nullable(),
  /** B1 fallback: FEE_USD per guest. */
  feeUsd: moneySchema,
  guests: z.array(passengerRefSchema),
  guestCount: countSchema,
  memberCount: countSchema,
  totalUsd: moneySchema,
  // TODO(B1): per-guest check-in state (checkedInAt, feeChargedUsd) once the schema has it.
})
export type WorkspaceReservation = z.infer<typeof workspaceReservationSchema>

export const paymentSchema = z.object({
  paymentId: idSchema,
  date: dateSchema,
  amount: positiveMoneySchema,
  method: z.enum(PAYMENT_METHODS),
})
export type Payment = z.infer<typeof paymentSchema>

export const groupWorkspaceSchema = z.object({
  group: z.object({
    groupId: idSchema,
    groupName: z.string(),
    groupType: z.string().nullable(),
    trip: z.object({
      tripId: idSchema,
      tripName: z.string(),
      shipId: idSchema,
      shipName: z.string(),
      summary: tripSummarySchema.nullable(),
    }),
    lead: passengerRefSchema.nullable(),
    memberCount: countSchema,
    cabinCount: countSchema,
  }),
  balance: groupBalanceSchema,
  members: z.array(workspaceMemberSchema),
  cabins: z.array(workspaceCabinSchema),
  occupancy: z.array(occupancyRowSchema),
  packages: packageGridSchema,
  reservations: z.array(workspaceReservationSchema),
  payments: z.array(paymentSchema),
  statement: groupStatementSchema,
})
export type GroupWorkspace = z.infer<typeof groupWorkspaceSchema>

// --- Mutations ---------------------------------------------------------------------------

// POST /api/trips/:tripId/groups — lead is added as the first member (R1 applies).
export const createGroupBodySchema = z.object({
  groupName: text(MAX_LEN['AK_GUEST_GROUP.GROUP_NAME']),
  groupType: groupTypeSchema.optional(),
  leadPassengerId: idSchema,
})
export type CreateGroupBody = z.infer<typeof createGroupBodySchema>

// PATCH /api/groups/:groupId
export const updateGroupBodySchema = z
  .object({
    groupName: text(MAX_LEN['AK_GUEST_GROUP.GROUP_NAME']).optional(),
    groupType: groupTypeSchema.optional(),
  })
  .refine(atLeastOneField, AT_LEAST_ONE_FIELD)
export type UpdateGroupBody = z.infer<typeof updateGroupBodySchema>

// POST /api/groups/:groupId/members — R1: already in another group on this trip →
// RULE_VIOLATION R1, message names that group.
export const addMemberBodySchema = z.object({ passengerId: idSchema })
export type AddMemberBody = z.infer<typeof addMemberBodySchema>

// PUT /api/groups/:groupId/lead — moves the lead in one step (exactly one lead).
export const setLeadBodySchema = z.object({ passengerId: idSchema })
export type SetLeadBody = z.infer<typeof setLeadBodySchema>
