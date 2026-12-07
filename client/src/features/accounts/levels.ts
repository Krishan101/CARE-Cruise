import { PERMISSION_LEVELS, type PermissionLevel } from '@care/shared/schema'
import { ROLE_LABEL } from '../../lib/auth.ts'

export const LEVEL_OPTIONS = PERMISSION_LEVELS.map((level) => ({ value: level, label: ROLE_LABEL[level] }))

/** What each access level can do, shown under the access level field. */
export const LEVEL_HELP: Record<PermissionLevel, string> = {
  ADMIN: 'Everything, including ships, catalogs and staff accounts.',
  TRIPS_AND_BOOKINGS: 'Trips, itineraries and pricing, plus all booking work.',
  BOOKINGS_ONLY: 'Passengers, groups, cabins, packages, reservations and payments.',
}

export const isLevel = (v: string | null): v is PermissionLevel => PERMISSION_LEVELS.includes(v as PermissionLevel)
