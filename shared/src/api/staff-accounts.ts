import { z } from 'zod'
import { MAX_LEN, PERMISSION_LEVELS } from '../schema/index.ts'
import { AT_LEAST_ONE_FIELD, atLeastOneField, dateTimeSchema, idParamSchema, idSchema, text } from './common.ts'
import { passwordSchema, usernameSchema } from './auth.ts'

export const staffAccountParamsSchema = z.object({ accountId: idParamSchema })
export type StaffAccountParams = z.infer<typeof staffAccountParamsSchema>

export const staffAccountSchema = z.object({
  accountId: idSchema,
  username: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  permissionLevel: z.enum(PERMISSION_LEVELS),
  isActive: z.boolean(),
  mustChangePassword: z.boolean(),
  createdDate: dateTimeSchema,
  createdBy: z.object({ accountId: idSchema, displayName: z.string() }).nullable(),
})
export type StaffAccount = z.infer<typeof staffAccountSchema>

export const staffAccountListSchema = z.array(staffAccountSchema)

// POST /api/staff-accounts — creates AK_USER_ACCOUNT (STAFF) + AK_STAFF_ACCOUNT in one transaction,
// MUST_CHANGE_PASSWORD='T'.
export const createStaffAccountBodySchema = z.object({
  firstName: text(MAX_LEN['AK_STAFF_ACCOUNT.FIRST_NAME']),
  lastName: text(MAX_LEN['AK_STAFF_ACCOUNT.LAST_NAME']),
  username: usernameSchema,
  permissionLevel: z.enum(PERMISSION_LEVELS),
  initialPassword: passwordSchema,
})
export type CreateStaffAccountBody = z.infer<typeof createStaffAccountBodySchema>

// PATCH /api/staff-accounts/:accountId
export const updateStaffAccountBodySchema = z
  .object({
    permissionLevel: z.enum(PERMISSION_LEVELS).optional(),
    isActive: z.boolean().optional(),
  })
  .refine(atLeastOneField, AT_LEAST_ONE_FIELD)
export type UpdateStaffAccountBody = z.infer<typeof updateStaffAccountBodySchema>
