import { useMemo, useState } from 'react'
import { DropdownMenu } from '@astryxdesign/core/DropdownMenu'
import type { DropdownMenuOption } from '@astryxdesign/core/DropdownMenu'
import { Icon } from '@astryxdesign/core/Icon'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { formatDateRange } from '@care/shared/rules'
import type { TripListItem } from '@care/shared/api'
import { useLocation, useNavigate } from 'react-router-dom'
import { ChevronsUpDown } from 'lucide-react'
import { useTrips, sortTrips } from '../lib/trips.ts'
import { isNotImplemented } from '../lib/api.ts'

const TRIP_PAGES = ['groups', 'manifest', 'itinerary', 'pricing']

/**
 * Swap the trip in the URL and keep the page (`/trips/7/groups` → `/trips/9/groups`).
 * From a record page (a group) go to the new trip's list page instead.
 */
function switchTripPath(pathname: string, tripId: number): string {
  const m = /^\/trips\/\d+\/([^/]+)(\/.*)?$/.exec(pathname)
  const page = m && TRIP_PAGES.includes(m[1]) ? m[1] : 'groups'
  return `/trips/${tripId}/${page}`
}

function tripDates(t: TripListItem): string {
  return t.summary ? formatDateRange(t.summary.startDateTime, t.summary.endDateTime) : 'No itinerary yet'
}

/**
 * Sidebar trip switcher: name, ship and dates of the current trip; the menu
 * lists trips (upcoming and sailing first) and filters as you type.
 * Tolerates `GET /api/trips` returning 501 until S5.
 */
export function TripSwitcher({ tripId }: { tripId: number | null }) {
  const trips = useTrips()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [filter, setFilter] = useState('')

  const current = trips.data?.find((t) => t.tripId === tripId) ?? null

  const items: DropdownMenuOption[] = useMemo(() => {
    if (!trips.data) return []
    const q = filter.trim().toLowerCase()
    return sortTrips(trips.data)
      .filter((t) => !q || t.tripName.toLowerCase().includes(q) || t.shipName.toLowerCase().includes(q))
      .map((t) => ({
        id: String(t.tripId),
        label: t.tripName,
        description: `${t.shipName}, ${tripDates(t)}`,
        onClick: () => navigate(switchTripPath(pathname, t.tripId)),
      }))
  }, [trips.data, filter, navigate, pathname])

  let title: string
  let lines: string[]
  if (trips.isPending) {
    title = 'Loading trips'
    lines = []
  } else if (trips.error) {
    title = 'Trips unavailable'
    lines = [isNotImplemented(trips.error) ? 'The trip list arrives with S5' : 'The trip list could not load']
  } else if (current) {
    title = current.tripName
    lines = [current.shipName, tripDates(current)]
  } else {
    title = tripId != null ? `Trip ${tripId}` : 'Choose a trip'
    lines = []
  }

  return (
    <DropdownMenu
      items={items.length ? items : [{ label: trips.data ? 'No trips match' : title, isDisabled: true }]}
      header={
        trips.data ? (
          <TextInput label="Filter trips" isLabelHidden placeholder="Filter trips" size="sm" value={filter} onChange={setFilter} startIcon="search" />
        ) : undefined
      }
      menuWidth={280}
      onOpenChange={(open) => (open ? undefined : setFilter(''))}
      renderTrigger={(props) => (
        <HStack
          as="button"
          {...props}
          gap={2}
          padding={2}
          vAlign="center"
          aria-label={`Trip: ${title}. Switch trip`}
          className="w-full cursor-pointer rounded-md text-start transition-colors duration-120 motion-reduce:transition-none hover:bg-overlay-hover focus-visible:outline-2 focus-visible:outline-accent-bg"
        >
          <VStack gap={0.5} className="min-w-0 flex-1">
            <Text type="label" color="primary" maxLines={1}>
              {title}
            </Text>
            {lines.map((l) => (
              <Text key={l} type="supporting" color="secondary" maxLines={1} hasTabularNumbers>
                {l}
              </Text>
            ))}
          </VStack>
          <Icon icon={ChevronsUpDown} size="sm" color="secondary" />
        </HStack>
      )}
    />
  )
}
