import type { PassengerDetail, PortalAccount, TripStatus } from '@care/shared/api'
import type { Gender } from '@care/shared/schema'
import type { StatusTone } from '../../ui/index.ts'

export const GENDER_LABELS: Record<Gender, string> = { MALE: 'Male', FEMALE: 'Female', OTHER: 'Other' }

export const TRIP_STATUS: Record<TripStatus, { tone: StatusTone; label: string }> = {
  UPCOMING: { tone: 'gray', label: 'Upcoming' },
  SAILING: { tone: 'success', label: 'Sailing' },
  COMPLETED: { tone: 'gray', label: 'Completed' },
}

/** DESIGN.md §Domain statuses: Active, Inactive, Password reset pending. */
export function accountStatus(a: PortalAccount): { tone: StatusTone; label: string } {
  if (!a.isActive) return { tone: 'gray', label: 'Inactive' }
  if (a.mustChangePassword) return { tone: 'warning', label: 'Password reset pending' }
  return { tone: 'success', label: 'Active' }
}

export function formatAddress(p: Pick<PassengerDetail, 'streetAddress' | 'city' | 'state' | 'postalCode' | 'country'>): string {
  return [p.streetAddress, p.city, p.state, p.postalCode, p.country].filter(Boolean).join(', ')
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Today as `YYYY-MM-DD` in local time. */
export function todayIso(d = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
