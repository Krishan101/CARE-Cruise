import { useCallback, useEffect, useState } from 'react'
import { AppShell } from '@astryxdesign/core/AppShell'
import { SideNav, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav'
import { Outlet, useLocation } from 'react-router-dom'
import { getLastTripId, setLastTripId } from '../lib/trips.ts'
import { CommandBar } from './CommandBar.tsx'
import { useTripIdParam } from './params.ts'
import { useSessionUser } from './session.ts'
import { NAV_SECTIONS, currentNavId, navFor } from './nav.ts'
import { TripSwitcher } from './TripSwitcher.tsx'
import { UserMenu } from './UserMenu.tsx'
import { useShortcuts } from './useShortcuts.ts'

/**
 * Staff console shell (DESIGN.md §Staff console — layout): 248px sidebar with
 * the trip switcher, role-filtered nav in three sections, and the user block;
 * Ctrl+K command bar; `/` page search.
 */
export function StaffLayout() {
  const me = useSessionUser()
  const { pathname } = useLocation()
  const urlTripId = useTripIdParam()
  const tripId = urlTripId ?? getLastTripId()
  const [isCommandOpen, setCommandOpen] = useState(false)

  useEffect(() => {
    if (urlTripId != null) setLastTripId(urlTripId)
  }, [urlTripId])

  const openCommandBar = useCallback(() => setCommandOpen(true), [setCommandOpen])
  useShortcuts(openCommandBar)

  const entries = navFor(me.role, tripId)
  const currentId = currentNavId(entries, pathname, tripId)

  return (
    <AppShell
      variant="elevated"
      contentPadding={0}
      mobileNav={{ breakpoint: 'none' }}
      sideNav={
        <SideNav header={<TripSwitcher tripId={tripId} />} footer={<UserMenu />}>
          {NAV_SECTIONS.map((section) => {
            const items = entries.filter((e) => e.section === section)
            if (items.length === 0) return null
            return (
              <SideNavSection key={section} title={section}>
                {items.map((e) => (
                  <SideNavItem
                    key={e.id}
                    label={e.label}
                    icon={e.icon}
                    href={e.to(tripId)}
                    isSelected={e.id === currentId}
                  />
                ))}
              </SideNavSection>
            )
          })}
        </SideNav>
      }
    >
      <Outlet />
      <CommandBar isOpen={isCommandOpen} onOpenChange={setCommandOpen} entries={entries} tripId={tripId} />
    </AppShell>
  )
}
