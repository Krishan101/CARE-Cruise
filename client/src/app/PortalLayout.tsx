import { useEffect } from 'react'
import { AppShell } from '@astryxdesign/core/AppShell'
import { Text } from '@astryxdesign/core/Text'
import { Theme } from '@astryxdesign/core/theme'
import { TopNav, TopNavHeading, TopNavItem } from '@astryxdesign/core/TopNav'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Outlet, useLocation } from 'react-router-dom'
import { usePortalTrips } from '../lib/portal.ts'
import { carePortalTheme } from '../ui/theme/index.ts'
import { useTripIdParam } from './params.ts'

const LAST_PORTAL_TRIP = 'care.portal.lastTripId'

const SECTIONS = [
  { label: 'Overview', path: '' },
  { label: 'Itinerary', path: '/itinerary' },
  { label: 'Dining', path: '/dining' },
  { label: 'Activities', path: '/activities' },
  { label: 'Statement', path: '/statement' },
]

/**
 * Passenger portal shell (DESIGN.md §Passenger portal): CARE Portal theme, top
 * bar (wordmark, trip name, section links, Account at the right) over one
 * centred column, max 1120px. No sidebar.
 */
export function PortalLayout() {
  const { pathname } = useLocation()
  const urlTripId = useTripIdParam()
  const stored = Number(sessionStorage.getItem(LAST_PORTAL_TRIP))
  const tripId = urlTripId ?? (Number.isInteger(stored) && stored > 0 ? stored : null)
  const trips = usePortalTrips()
  const trip = trips.data?.find((t) => t.tripId === tripId)

  useEffect(() => {
    if (urlTripId != null) sessionStorage.setItem(LAST_PORTAL_TRIP, String(urlTripId))
  }, [urlTripId])

  const base = tripId != null ? `/portal/trips/${tripId}` : null

  return (
    <Theme theme={carePortalTheme} mode="light">
      <AppShell
        variant="wash"
        height="auto"
        mobileNav={{ breakpoint: 'none' }}
        topNav={
          <TopNav
            label="Portal"
            heading={<TopNavHeading heading="CARE" headingHref="/portal" />}
            startContent={
              <HStack gap={4} vAlign="center">
                {trip && (
                  <Text type="label" color="secondary" maxLines={1}>
                    {trip.tripName}
                  </Text>
                )}
                {base && (
                  <HStack gap={1} vAlign="center">
                    {SECTIONS.map((s) => (
                      <TopNavItem key={s.label} label={s.label} href={base + s.path} isSelected={pathname === base + s.path} />
                    ))}
                  </HStack>
                )}
              </HStack>
            }
            endContent={<TopNavItem label="Account" href="/portal/account" isSelected={pathname === '/portal/account'} />}
          />
        }
      >
        <VStack padding={8} gap={8} maxWidth={1120} className="mx-auto w-full">
          <Outlet />
        </VStack>
      </AppShell>
    </Theme>
  )
}
