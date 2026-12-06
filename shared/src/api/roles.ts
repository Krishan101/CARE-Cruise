/**
 * Effective roles (handoff §4): the three staff PERMISSION_LEVEL values plus PASSENGER.
 * TRIPS_AND_BOOKINGS ⊇ BOOKINGS_ONLY; ADMIN ⊇ everything staff can do.
 */
export const ROLES = ['ADMIN', 'TRIPS_AND_BOOKINGS', 'BOOKINGS_ONLY', 'PASSENGER'] as const
export type Role = (typeof ROLES)[number]

/** Marker for endpoints that need no session (login). */
export type PublicAccess = 'PUBLIC'
/** What an endpoint's `roles` list may contain. */
export type Access = Role | PublicAccess

export const ADMIN_ONLY = ['ADMIN'] as const satisfies readonly Role[]
export const TRIP_PLANNERS = ['ADMIN', 'TRIPS_AND_BOOKINGS'] as const satisfies readonly Role[]
export const ALL_STAFF = ['ADMIN', 'TRIPS_AND_BOOKINGS', 'BOOKINGS_ONLY'] as const satisfies readonly Role[]
export const PASSENGER_ONLY = ['PASSENGER'] as const satisfies readonly Role[]
export const ANY_AUTHENTICATED = ROLES
/** Anyone, signed in or not. The only entry is the 'PUBLIC' marker. */
export const PUBLIC = ['PUBLIC'] as const satisfies readonly Access[]
