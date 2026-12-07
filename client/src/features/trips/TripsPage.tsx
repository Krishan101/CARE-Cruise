import { useEffect, useMemo, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Link } from '@astryxdesign/core/Link'
import { Selector } from '@astryxdesign/core/Selector'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useNavigate } from 'react-router-dom'
import type { TripListItem, TripStatus } from '@care/shared/api'
import { ErrorPage } from '../../app/StatusPages.tsx'
import { TRIP_PLANNERS } from '../../app/nav.ts'
import { useSessionUser } from '../../app/session.ts'
import { fieldError, toInlineError } from '../../lib/errors.ts'
import { sortTrips, useTrips } from '../../lib/trips.ts'
import { DataTable, DateRange, EMPTY_VALUE, EmptyState, fieldStatus, Page, PageHeader, RuleNotice, SidePanel, StatusTag } from '../../ui/index.ts'
import type { DataColumn, StatusTone } from '../../ui/index.ts'
import { useCreateTrip, useShips } from './api.ts'

const STATUS: Record<TripStatus, { label: string; tone: StatusTone }> = {
  UPCOMING: { label: 'Upcoming', tone: 'gray' },
  SAILING: { label: 'Sailing', tone: 'success' },
  COMPLETED: { label: 'Completed', tone: 'gray' },
}

type Row = TripListItem & Record<string, unknown>

/** `/trips` (S5): every trip across ships. A and TB can start a new trip. */
export function TripsPage() {
  const me = useSessionUser()
  const canPlan = TRIP_PLANNERS.includes(me.role)
  const trips = useTrips()
  const [q, setQ] = useState('')
  const [isCreating, setIsCreating] = useState(false)

  // `N` starts the page's create action (DESIGN.md §Keyboard).
  useEffect(() => {
    if (!canPlan) return
    const onKey = (e: KeyboardEvent) => {
      const t = e.target
      const typing = t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))
      if (e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.metaKey && !e.altKey && !typing) {
        e.preventDefault()
        setIsCreating(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [canPlan])

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return sortTrips(trips.data ?? []).filter(
      (t) => !needle || t.tripName.toLowerCase().includes(needle) || t.shipName.toLowerCase().includes(needle),
    ) as Row[]
  }, [trips.data, q])

  if (trips.error) return <ErrorPage error={trips.error} />

  const newTrip = canPlan ? <Button label="New trip" variant="primary" onClick={() => setIsCreating(true)} /> : undefined

  const columns: DataColumn<Row>[] = [
    { key: 'tripName', header: 'Trip', render: (t) => <Link href={`/trips/${t.tripId}`}>{t.tripName}</Link> },
    { key: 'shipName', header: 'Ship' },
    {
      key: 'route',
      header: 'Route',
      render: (t) =>
        t.summary ? `${t.summary.startPortName} to ${t.summary.endPortName}` : (
          <Link href={`/trips/${t.tripId}/itinerary`}>No itinerary yet</Link>
        ),
    },
    { key: 'dates', header: 'Dates', render: (t) => <DateRange start={t.summary?.startDateTime} end={t.summary?.endDateTime} /> },
    { key: 'nights', header: 'Nights', numeric: true, render: (t) => t.summary?.nights ?? EMPTY_VALUE },
    {
      key: 'status',
      header: 'Status',
      render: (t) => (t.summary ? <StatusTag {...STATUS[t.summary.status]} /> : <Text color="secondary">Not planned</Text>),
    },
    { key: 'groupCount', header: 'Groups', numeric: true },
    { key: 'cabins', header: 'Cabins booked', numeric: true, render: (t) => `${t.cabinsBooked} of ${t.cabinsOffered}` },
  ]

  return (
    <Page>
      <PageHeader title="Trips" actions={newTrip} />
      {trips.isPending ? null : (
        <DataTable
          rows={rows}
          columns={columns}
          idKey="tripId"
          noun="trip"
          search={{ value: q, onChange: setQ, label: 'Search trips', placeholder: 'Search trips or ships' }}
          empty={<EmptyState title={q ? 'No trips match your search' : 'No trips yet'} action={q ? undefined : newTrip} />}
        />
      )}
      {canPlan && <NewTripPanel isOpen={isCreating} onClose={() => setIsCreating(false)} />}
    </Page>
  )
}

/** Name + ship, then straight to the itinerary (W2: lands with one empty port call). */
function NewTripPanel({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const navigate = useNavigate()
  const ships = useShips(isOpen)
  const create = useCreateTrip()
  const [name, setName] = useState('')
  const [shipId, setShipId] = useState('')

  const close = () => {
    setName('')
    setShipId('')
    create.reset()
    onClose()
  }

  const submit = () =>
    create.mutate(
      { tripName: name.trim(), shipId: Number(shipId) },
      {
        onSuccess: (trip) => {
          close()
          navigate(`/trips/${trip.tripId}/itinerary`)
        },
      },
    )

  const ship = ships.data?.find((s) => String(s.shipId) === shipId)
  const err = toInlineError(create.error)
  const shipsError = ships.error ? toInlineError(ships.error)?.message : undefined

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={close}
      title="New trip"
      isDirty={name !== '' || shipId !== ''}
      primary={{
        label: 'Create trip',
        onSubmit: submit,
        isLoading: create.isPending,
        isDisabled: !name.trim() || !shipId,
      }}
    >
      <TextInput
        label="Trip name"
        value={name}
        onChange={setName}
        status={fieldStatus(fieldError(create.error, 'tripName'))}
        data-autofocus
      />
      <Selector
        label="Ship"
        placeholder="Choose a ship"
        value={shipId}
        onChange={setShipId}
        isLoading={ships.isPending && isOpen}
        isDisabled={!!shipsError}
        disabledMessage={shipsError}
        options={(ships.data ?? []).map((s) => ({ value: String(s.shipId), label: s.shipName }))}
        status={fieldStatus(fieldError(create.error, 'shipId') ?? shipsError)}
      />
      {ship && !ship.locked && (
        <RuleNotice
          kind="soft"
          message={`Creating this trip locks ${ship.shipName}: its cabins, venues and restaurants can no longer be changed.`}
        />
      )}
      {err && !err.field && <RuleNotice kind="hard" message={err.message} />}
    </SidePanel>
  )
}
