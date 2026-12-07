import { useEffect, useMemo, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { DateTimeInput } from '@astryxdesign/core/DateTimeInput'
import { Icon } from '@astryxdesign/core/Icon'
import type { ISODateTimeString } from '@astryxdesign/core/DateTimeInput'
import { Link } from '@astryxdesign/core/Link'
import { pixel } from '@astryxdesign/core/Table'
import { Selector } from '@astryxdesign/core/Selector'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { TripDetail, TripListItem } from '@care/shared/api'
import { findOverlappingTrip, normDateTime, plural, ruleMessage, RULES } from '@care/shared/rules'
import { useTripIdParam } from '../../app/params.ts'
import { TRIP_PLANNERS } from '../../app/nav.ts'
import { useSessionUser } from '../../app/session.ts'
import { ErrorPage } from '../../app/StatusPages.tsx'
import { toInlineError } from '../../lib/errors.ts'
import { useTrips } from '../../lib/trips.ts'
import { DataTable, DateRange, DateTime, EMPTY_VALUE, fieldStatus, Page, PageHeader, RuleNotice } from '../../ui/index.ts'
import type { DataColumn, PageFact } from '../../ui/index.ts'
import { usePorts, useSaveSegments, useTrip } from './api.ts'
import { checkDraft, draftSummary, emptyRow, fixEnds, moveRow, rowsFromSegments, timeInPort, toSegmentInputs } from './draft.ts'
import type { DraftField, DraftRow } from './draft.ts'

/** `/trips/:tripId/itinerary` (S5, W2). A and TB edit a draft and save it in one go; B reads. */
export function ItineraryPage() {
  const tripId = useTripIdParam()!
  const trip = useTrip(tripId)
  if (trip.error) return <ErrorPage error={trip.error} />
  if (!trip.data) return null
  // Remount on save so the draft restarts from what the server stored.
  return <Itinerary key={JSON.stringify(trip.data.segments)} trip={trip.data} />
}

function Itinerary({ trip }: { trip: TripDetail }) {
  const me = useSessionUser()
  const canEdit = TRIP_PLANNERS.includes(me.role)
  const initial = useMemo(
    () => (trip.segments.length === 0 && canEdit ? [emptyRow()] : rowsFromSegments(trip.segments)),
    [trip.segments, canEdit],
  )
  const [rows, setRows] = useState<DraftRow[]>(initial)
  const ports = usePorts(canEdit)
  const trips = useTrips()
  const save = useSaveSegments(trip.tripId)

  const isDirty = JSON.stringify(toSegmentInputs(rows)) !== JSON.stringify(toSegmentInputs(initial))
  const check = checkDraft(rows)
  const summary = draftSummary(rows)
  const portName = (id: number | null) =>
    ports.data?.find((p) => p.portId === id)?.portName ?? trip.segments.find((s) => s.portId === id)?.portName ?? null

  // R3 mirrored up front with the shared rule; the server checks again on save.
  const clash = useMemo(() => overlapWith(trip, trips.data, summary.startDateTime, summary.endDateTime), [trip, trips.data, summary.startDateTime, summary.endDateTime])
  const saveError = toInlineError(save.error)
  const overlapMessage = clash
    ? ruleMessage(RULES.R3_TRIP_OVERLAP, {
        tripName: clash.tripName,
        startDate: clash.summary!.startDateTime,
        endDate: clash.summary!.endDateTime,
        shipName: trip.shipName,
      })
    : saveError?.rule === RULES.R3_TRIP_OVERLAP
      ? saveError.message
      : null

  // Warn before leaving the page with unsaved changes.
  useEffect(() => {
    if (!isDirty) return
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', onUnload)
    return () => window.removeEventListener('beforeunload', onUnload)
  }, [isDirty])

  const edit = (key: string, field: DraftField, value: string) => {
    save.reset()
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, [field]: value, isTouched: true } : r)))
  }
  const move = (index: number, by: -1 | 1) => {
    save.reset()
    setRows((rs) => moveRow(rs, index, by))
  }
  const add = () => setRows((rs) => fixEnds([...rs, emptyRow()]))
  const remove = (key: string) => setRows((rs) => fixEnds(rs.filter((r) => r.key !== key)))
  const discard = () => {
    save.reset()
    setRows(initial)
  }

  const savedNights = trip.summary?.nights ?? null
  const nightsWarning =
    canEdit && trip.groupCount > 0 && summary.nights != null && savedNights != null && summary.nights !== savedNights
      ? `${plural(trip.groupCount, 'group')} ${trip.groupCount === 1 ? 'is' : 'are'} booked on this trip. Changing the nights from ${savedNights} to ${summary.nights} changes their statements.`
      : null
  const blockReason = check.blockReason ?? (clash ? 'Change the dates so this trip no longer overlaps another' : null)
  const portsError = ports.error ? toInlineError(ports.error)?.message : undefined

  const facts: PageFact[] = [
    { label: 'Ship', value: trip.shipName },
    { label: 'From', value: portName(summary.startPortId) ?? EMPTY_VALUE },
    { label: 'To', value: portName(summary.endPortId) ?? EMPTY_VALUE },
    { label: 'Dates', value: <DateRange start={summary.startDateTime} end={summary.endDateTime} /> },
    { label: 'Nights', value: summary.nights ?? EMPTY_VALUE },
  ]

  const last = rows.length - 1
  type Row = DraftRow & Record<string, unknown>
  const columns: DataColumn<Row>[] = canEdit
    ? [
        { key: 'seq', header: '#', numeric: true, width: pixel(48), render: (r) => rows.indexOf(r) + 1 },
        {
          key: 'portId',
          header: 'Port',
          render: (r) => (
            <Selector
              label={`Port for port call ${rows.indexOf(r) + 1}`}
              isLabelHidden
              size="sm"
              hasSearch
              placeholder="Choose a port"
              value={r.portId}
              onChange={(v) => edit(r.key, 'portId', v)}
              isLoading={ports.isPending}
              isDisabled={!!portsError}
              disabledMessage={portsError}
              options={(ports.data ?? []).map((p) => ({ value: String(p.portId), label: p.portName }))}
              status={fieldStatus(check.cellErrors[r.key]?.portId)}
            />
          ),
        },
        {
          key: 'arrival',
          header: 'Arrives',
          render: (r) => {
            const i = rows.indexOf(r)
            return i === 0 ? <FixedEnd label="Embarkation" /> : <TimeCell row={r} field="arrival" label={`Arrival at port call ${i + 1}`} errors={check.cellErrors} onEdit={edit} />
          },
        },
        {
          key: 'departure',
          header: 'Departs',
          render: (r) => {
            const i = rows.indexOf(r)
            return i === last && rows.length > 1 ? (
              <FixedEnd label="Disembarkation" />
            ) : (
              <TimeCell row={r} field="departure" label={`Departure from port call ${i + 1}`} errors={check.cellErrors} onEdit={edit} />
            )
          },
        },
        { key: 'inPort', header: 'Time in port', render: (r) => timeInPort(r.arrival, r.departure) ?? EMPTY_VALUE },
        {
          key: 'actions',
          header: 'Order',
          render: (r) => {
            const i = rows.indexOf(r)
            const onKeyDown = (e: KeyboardEvent) => {
              if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return
              e.preventDefault()
              move(i, e.key === 'ArrowUp' ? -1 : 1)
            }
            return (
              <HStack gap={1} vAlign="center" onKeyDown={onKeyDown}>
                <Button label="Move up" icon={<Icon icon="arrowUp" size="sm" />} isIconOnly size="sm" variant="ghost" tooltip="Move up (Alt+Up)" isDisabled={i === 0} onClick={() => move(i, -1)} />
                <Button label="Move down" icon={<Icon icon="arrowDown" size="sm" />} isIconOnly size="sm" variant="ghost" tooltip="Move down (Alt+Down)" isDisabled={i === last} onClick={() => move(i, 1)} />
                {r.isNew && <Button label="Remove" size="sm" variant="ghost" onClick={() => remove(r.key)} />}
              </HStack>
            )
          },
        },
      ]
    : [
        { key: 'seq', header: '#', numeric: true, width: pixel(48), render: (r) => rows.indexOf(r) + 1 },
        { key: 'portId', header: 'Port', render: (r) => portName(Number(r.portId)) ?? EMPTY_VALUE },
        { key: 'arrival', header: 'Arrives', render: (r) => (rows.indexOf(r) === 0 ? 'Embarkation' : <DateTime value={r.arrival} />) },
        { key: 'departure', header: 'Departs', render: (r) => (rows.indexOf(r) === last ? 'Disembarkation' : <DateTime value={r.departure} />) },
        { key: 'inPort', header: 'Time in port', render: (r) => timeInPort(r.arrival, r.departure) ?? EMPTY_VALUE },
      ]

  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: 'Trips', href: '/trips' }, { label: trip.tripName, href: `/trips/${trip.tripId}` }, { label: 'Itinerary' }]}
        title="Itinerary"
        facts={facts}
        actions={
          canEdit && (
            <>
              <Button label="Discard" onClick={discard} isDisabled={!isDirty || save.isPending} />
              <Button
                label="Save itinerary"
                variant="primary"
                isLoading={save.isPending}
                isDisabled={!isDirty || !check.isValid || !!clash}
                onClick={() => save.mutate(toSegmentInputs(rows))}
              />
            </>
          )
        }
      />
      {overlapMessage && (
        <RuleNotice
          kind="page"
          status="error"
          title={`${overlapMessage}. Change the dates or the ship.`}
          action={clash && <Link href={`/trips/${clash.tripId}/itinerary`}>Open {clash.tripName}</Link>}
        />
      )}
      {saveError && saveError.rule !== RULES.R3_TRIP_OVERLAP && <RuleNotice kind="page" status="error" title={saveError.message} />}
      <VStack gap={3}>
        <DataTable rows={rows as Row[]} columns={columns} idKey="key" noun="port call" empty={<Text color="secondary">No port calls yet</Text>} />
        {canEdit && (
          <VStack gap={2}>
            <HStack>
              <Button label="Add port call" onClick={add} />
            </HStack>
            {isDirty && blockReason && <RuleNotice kind="hard" message={blockReason} />}
            {nightsWarning && <RuleNotice kind="soft" message={nightsWarning} />}
          </VStack>
        )}
      </VStack>
    </Page>
  )
}

/** First trip on the same ship (not this one) whose saved dates overlap the draft's. */
function overlapWith(trip: TripDetail, trips: TripListItem[] | undefined, start: string | null, end: string | null) {
  if (!trips || !start || !end) return undefined
  const others = trips.flatMap((t) =>
    t.shipId === trip.shipId && t.tripId !== trip.tripId && t.summary
      ? [{ ...t, startDateTime: t.summary.startDateTime, endDateTime: t.summary.endDateTime }]
      : [],
  )
  return findOverlappingTrip({ startDateTime: start, endDateTime: end }, others)
}

function FixedEnd({ label }: { label: string }) {
  return <Text color="secondary">{label}</Text>
}

function TimeCell({
  row,
  field,
  label,
  errors,
  onEdit,
}: {
  row: DraftRow
  field: 'arrival' | 'departure'
  label: string
  errors: Record<string, Partial<Record<DraftField, string>>>
  onEdit: (key: string, field: DraftField, value: string) => void
}) {
  return (
    <DateTimeInput
      label={label}
      isLabelHidden
      size="sm"
      hourFormat="24h"
      value={(row[field] || undefined) as ISODateTimeString | undefined}
      onChange={(v) => onEdit(row.key, field, v ? normDateTime(v) : '')}
      status={fieldStatus(errors[row.key]?.[field])}
    />
  )
}
