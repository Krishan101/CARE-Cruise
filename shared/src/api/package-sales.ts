import { z } from 'zod'
import { idSchema } from './common.ts'

// Package sales (S10, all staff). Whole trip, per guest. R6 / MIN_AGE at trip start.
// No unsell (B2). Returns GroupWorkspace.

// POST /api/groups/:groupId/packages
export const sellPackageBodySchema = z.object({
  passengerId: idSchema,
  packageId: idSchema,
})
export type SellPackageBody = z.infer<typeof sellPackageBodySchema>
