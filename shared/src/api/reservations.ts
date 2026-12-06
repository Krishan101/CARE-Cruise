import { z } from 'zod'
import { dateTimeSchema, idParamSchema, idSchema } from './common.ts'

// Entertainment reservations (S11, all staff). Group-level reservation; guests are members.
// MIN_AGE checked per guest (A4). Fee = FEE_USD per guest (B1 fallback). Returns GroupWorkspace.

export const reservationParamsSchema = z.object({ groupId: idParamSchema, reservationId: idParamSchema })
export type ReservationParams = z.infer<typeof reservationParamsSchema>

const passengerIdsSchema = z
  .array(idSchema)
  .min(1)
  .refine((ids) => new Set(ids).size === ids.length, 'Each guest once')

// POST /api/groups/:groupId/reservations
export const createReservationBodySchema = z.object({
  entertainmentId: idSchema,
  reservationDateTime: dateTimeSchema.nullable().optional(),
  passengerIds: passengerIdsSchema,
})
export type CreateReservationBody = z.infer<typeof createReservationBodySchema>

// POST /api/groups/:groupId/reservations/:reservationId/guests
export const addReservationGuestsBodySchema = z.object({
  passengerIds: passengerIdsSchema,
})
export type AddReservationGuestsBody = z.infer<typeof addReservationGuestsBodySchema>

// TODO(B1): check-in endpoint goes here once AK_ENT_RESERVATION_GUEST gets
// CHECKED_IN_AT + FEE_CHARGED_USD. Deliberately not defined until the schema change lands.
