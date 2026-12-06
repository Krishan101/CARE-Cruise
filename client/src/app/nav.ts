import type { ComponentType, SVGProps } from 'react'
import { createElement } from 'react'
import {
  Anchor,
  BookOpen,
  ClipboardList,
  Contact,
  LayoutGrid,
  Route,
  Ship,
  Tag,
  UserCog,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Role } from '@care/shared/api'

export const ALL_STAFF: readonly Role[] = ['ADMIN', 'TRIPS_AND_BOOKINGS', 'BOOKINGS_ONLY']
export const TRIP_PLANNERS: readonly Role[] = ['ADMIN', 'TRIPS_AND_BOOKINGS']
export const ADMIN_ONLY: readonly Role[] = ['ADMIN']
export const PASSENGER_ONLY: readonly Role[] = ['PASSENGER']

type SvgIcon = ComponentType<SVGProps<SVGSVGElement>>

/** Lucide at the DESIGN.md stroke (1.5); Astryx Icon sets size and colour. */
export function lucide(icon: LucideIcon): SvgIcon {
  const Wrapped = (props: SVGProps<SVGSVGElement>) =>
    createElement(icon as unknown as SvgIcon, { strokeWidth: 1.5, ...props })
  return Wrapped
}

export type NavSection = 'This trip' | 'Directory' | 'Admin'

export interface NavEntry {
  id: string
  label: string
  section: NavSection
  roles: readonly Role[]
  icon: SvgIcon
  /** Needs a trip id in the URL. */
  isTripScoped?: boolean
  /** Path for this entry; trip-scoped entries take the trip id. */
  to: (tripId: number | null) => string
  /** Path prefix that marks the entry as current. */
  match: (tripId: number | null) => string
}

const trip = (tripId: number | null, rest: string) => `/trips/${tripId ?? 0}/${rest}`

/** Every sidebar / Ctrl+K destination in DESIGN.md §Screens, with its roles. */
export const NAV: NavEntry[] = [
  { id: 'groups', label: 'Groups', section: 'This trip', roles: ALL_STAFF, icon: lucide(Users), isTripScoped: true, to: (t) => trip(t, 'groups'), match: (t) => trip(t, 'groups') },
  { id: 'manifest', label: 'Manifest', section: 'This trip', roles: ALL_STAFF, icon: lucide(ClipboardList), isTripScoped: true, to: (t) => trip(t, 'manifest'), match: (t) => trip(t, 'manifest') },
  { id: 'itinerary', label: 'Itinerary', section: 'This trip', roles: ALL_STAFF, icon: lucide(Route), isTripScoped: true, to: (t) => trip(t, 'itinerary'), match: (t) => trip(t, 'itinerary') },
  { id: 'pricing', label: 'Cabin pricing', section: 'This trip', roles: TRIP_PLANNERS, icon: lucide(Tag), isTripScoped: true, to: (t) => trip(t, 'pricing'), match: (t) => trip(t, 'pricing') },
  { id: 'passengers', label: 'Passengers', section: 'Directory', roles: ALL_STAFF, icon: lucide(Contact), to: () => '/passengers', match: () => '/passengers' },
  { id: 'trips', label: 'Trips', section: 'Directory', roles: ALL_STAFF, icon: lucide(Ship), to: () => '/trips', match: () => '/trips' },
  { id: 'fleet', label: 'Fleet', section: 'Admin', roles: ADMIN_ONLY, icon: lucide(Anchor), to: () => '/fleet', match: () => '/fleet' },
  { id: 'catalogs', label: 'Catalogs', section: 'Admin', roles: ADMIN_ONLY, icon: lucide(BookOpen), to: () => '/catalogs/ports', match: () => '/catalogs' },
  { id: 'accounts', label: 'Staff accounts', section: 'Admin', roles: ADMIN_ONLY, icon: lucide(UserCog), to: () => '/admin/accounts', match: () => '/admin/accounts' },
  ...(import.meta.env.DEV
    ? [{ id: 'dev-ui', label: 'UI kit', section: 'Admin' as const, roles: ADMIN_ONLY, icon: lucide(LayoutGrid), to: () => '/dev/ui', match: () => '/dev/ui' }]
    : []),
]

export const NAV_SECTIONS: NavSection[] = ['This trip', 'Directory', 'Admin']

/** Entries this role may see; trip-scoped ones only when a trip is known. */
export function navFor(role: Role, tripId: number | null): NavEntry[] {
  return NAV.filter((n) => n.roles.includes(role) && (!n.isTripScoped || tripId != null))
}

/** The current entry: the longest matching prefix wins (`/trips/7/groups` beats `/trips`). */
export function currentNavId(entries: NavEntry[], pathname: string, tripId: number | null): string | null {
  let best: { id: string; len: number } | null = null
  for (const n of entries) {
    const m = n.match(tripId)
    if ((pathname === m || pathname.startsWith(`${m}/`)) && (!best || m.length > best.len)) best = { id: n.id, len: m.length }
  }
  return best?.id ?? null
}
