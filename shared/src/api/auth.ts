import { z } from 'zod'
import { ACCOUNT_TYPES, MAX_LEN, PERMISSION_LEVELS, USERNAME_MIN_LEN } from '../schema/index.ts'
import { idSchema } from './common.ts'
import { ROLES } from './roles.ts'

/** New-password policy (bcrypt reads at most 72 bytes). */
export const passwordSchema = z.string().min(8, 'At least 8 characters').max(72)

export const usernameSchema = z
  .string()
  .trim()
  .min(USERNAME_MIN_LEN)
  .max(MAX_LEN['AK_USER_ACCOUNT.USERNAME'])

// POST /api/auth/login
export const loginBodySchema = z.object({
  /** Staff username, or the passenger's email. */
  username: z.string().trim().min(1),
  password: z.string().min(1),
})
export type LoginBody = z.infer<typeof loginBodySchema>

// GET /api/auth/me (also returned by login and change-password)
export const meSchema = z.object({
  accountId: idSchema,
  username: z.string(),
  accountType: z.enum(ACCOUNT_TYPES),
  /** Staff only; null for passengers. */
  permissionLevel: z.enum(PERMISSION_LEVELS).nullable(),
  /** Effective role used by RBAC. */
  role: z.enum(ROLES),
  /** While true, only change-password / me / logout are allowed. */
  mustChangePassword: z.boolean(),
  /** "First Last" from the staff or passenger row. */
  displayName: z.string(),
  /** Passenger accounts only; null for staff. */
  passengerId: idSchema.nullable(),
})
export type Me = z.infer<typeof meSchema>

// POST /api/auth/change-password
export const changePasswordBodySchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: passwordSchema,
  })
  .refine((b) => b.newPassword !== b.currentPassword, {
    message: 'New password must differ from the current one',
    path: ['newPassword'],
  })
export type ChangePasswordBody = z.infer<typeof changePasswordBodySchema>
