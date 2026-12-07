import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { Link } from '@astryxdesign/core/Link'
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useNavigate, useParams } from 'react-router-dom'
import type { PassengerDetail, PassengerGroupHistory, PassengerSearchResult } from '@care/shared/api'
import { defaultPassengerPassword, formatDate } from '@care/shared/rules'
import { isApiError } from '../../lib/api.ts'
import { toInlineError } from '../../lib/errors.ts'
import { DataTable, DateRange, DateTime, EMPTY_VALUE, EmptyState, Page, PageHeader, RuleNotice, StatusTag } from '../../ui/index.ts'
import type { DataColumn } from '../../ui/index.ts'
import {
  toSearchQuery,
  useCreatePortalAccount,
  useDebounced,
  usePassenger,
  usePassengerSearch,
  useSetPortalAccountActive,
} from './api.ts'
import { accountStatus, formatAddress, GENDER_LABELS, TRIP_STATUS } from './format.ts'
import { PassengerPanel } from './PassengerPanel.tsx'

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

/** `N` starts the page's create action (DESIGN.md §Keyboard). */
function useNewShortcut(onNew: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(e.target)) {
        e.preventDefault()
        onNew()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onNew])
}

const resultColumns: DataColumn<PassengerSearchResult>[] = [
  {
    key: 'name',
    header: 'Name',
    render: (p) => <Link href={`/passengers/${p.passengerId}`}>{p.fullName}</Link>,
  },
  { key: 'age', header: 'Age', numeric: true },
  { key: 'email', header: 'Email' },
  { key: 'phone', header: 'Phone', render: (p) => <Text hasTabularNumbers>{p.phone}</Text> },
  { key: 'country', header: 'Country' },
]

/** `/passengers` (all staff): find a returning customer by exact email or phone, or by name; create one. */
export function PassengersPage() {
  const navigate = useNavigate()
  const [term, setTerm] = useState('')
  const [isPanelOpen, setPanelOpen] = useState(false)
  const query = toSearchQuery(useDebounced(term))
  const search = usePassengerSearch(query)
  const rows = query ? (search.data ?? []) : []
  const openNew = useCallback(() => setPanelOpen(true), [])
  useNewShortcut(openNew)

  const searchError = toInlineError(search.error)
  const newButton = <Button label="New passenger" variant="primary" onClick={openNew} tooltip="Shortcut: N" />

  const empty = !query ? (
    <EmptyState title="Search by email or phone to find a passenger" description="Email and phone must match exactly. Type a name to filter by name." />
  ) : search.isFetching ? (
    <EmptyState title="Searching" />
  ) : query.email ?? query.phone ? (
    <EmptyState title={`No passenger with ${query.email ? 'this email' : 'this phone number'}`} action={newButton} />
  ) : (
    <EmptyState title="No passengers match this name" action={newButton} />
  )

  return (
    <Page>
      <PageHeader title="Passengers" actions={newButton} />
      <VStack gap={3}>
        <DataTable
          rows={rows}
          columns={resultColumns}
          idKey="passengerId"
          noun="passenger"
          search={{ value: term, onChange: setTerm, label: 'Search passengers', placeholder: 'Email, phone or name' }}
          empty={empty}
        />
        {searchError && <RuleNotice kind="hard" message={searchError.message} />}
      </VStack>
      <PassengerPanel
        isOpen={isPanelOpen}
        onClose={() => setPanelOpen(false)}
        initial={{ email: query?.email ?? '', phone: query?.phone ?? '' }}
        onCreated={(p) => navigate(`/passengers/${p.passengerId}`)}
      />
    </Page>
  )
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <VStack gap={3}>
      <HStack gap={4} hAlign="between" vAlign="center">
        <Heading level={4} accessibilityLevel={2}>
          {title}
        </Heading>
        {action}
      </HStack>
      {children}
    </VStack>
  )
}

const historyColumns: DataColumn<PassengerGroupHistory>[] = [
  {
    key: 'group',
    header: 'Group',
    render: (g) => <Link href={`/trips/${g.tripId}/groups/${g.groupId}`}>{g.groupName}</Link>,
  },
  { key: 'tripName', header: 'Trip' },
  { key: 'dates', header: 'Dates', render: (g) => <DateRange start={g.tripSummary?.startDateTime} end={g.tripSummary?.endDateTime} /> },
  { key: 'nights', header: 'Nights', numeric: true, render: (g) => g.tripSummary?.nights ?? EMPTY_VALUE },
  { key: 'role', header: 'Role', render: (g) => (g.isLead ? 'Lead' : 'Member') },
  {
    key: 'status',
    header: 'Trip status',
    render: (g) => (g.tripSummary ? <StatusTag {...TRIP_STATUS[g.tripSummary.status]} /> : EMPTY_VALUE),
  },
]

function PortalAccountSection({ passenger }: { passenger: PassengerDetail }) {
  const create = useCreatePortalAccount(passenger.passengerId)
  const setActive = useSetPortalAccountActive(passenger.passengerId)
  const account = passenger.portalAccount
  const error = toInlineError(create.error ?? setActive.error)
  const firstPassword = `Date of birth as YYYYMMDD: ${defaultPassengerPassword(passenger.dateOfBirth)}`

  if (!account) {
    return (
      <Section title="Portal account">
        <VStack gap={3} maxWidth={560}>
          <MetadataList label={{ position: 'start', width: 200 }}>
            <MetadataListItem label="Status">{EMPTY_VALUE}</MetadataListItem>
            <MetadataListItem label="Username">{passenger.email}</MetadataListItem>
            <MetadataListItem label="First password">
              <Text hasTabularNumbers>{firstPassword}</Text>
            </MetadataListItem>
          </MetadataList>
          <Text type="supporting" color="secondary">
            The passenger signs in with their email and must choose a new password at first sign-in.
          </Text>
          <VStack gap={1} hAlign="start">
            <Button label="Create portal account" variant="primary" isLoading={create.isPending} onClick={() => create.mutate(undefined)} />
            {error && <RuleNotice kind="hard" message={error.message} />}
          </VStack>
        </VStack>
      </Section>
    )
  }

  const status = accountStatus(account)
  return (
    <Section title="Portal account">
      <VStack gap={3} maxWidth={560}>
        <MetadataList label={{ position: 'start', width: 200 }}>
          <MetadataListItem label="Status">
            <StatusTag tone={status.tone} label={status.label} />
          </MetadataListItem>
          <MetadataListItem label="Username">{account.username}</MetadataListItem>
          <MetadataListItem label="Created">
            <DateTime value={account.createdDate} />
          </MetadataListItem>
          {account.mustChangePassword && (
            <MetadataListItem label="First password">
              <Text hasTabularNumbers>{firstPassword}</Text>
            </MetadataListItem>
          )}
        </MetadataList>
        <VStack gap={1} hAlign="start">
          <Button
            label={account.isActive ? 'Deactivate account' : 'Activate account'}
            isLoading={setActive.isPending}
            onClick={() => setActive.mutate(!account.isActive)}
          />
          {error && <RuleNotice kind="hard" message={error.message} />}
        </VStack>
      </VStack>
    </Section>
  )
}

/** `/passengers/:passengerId` (all staff): profile, trips and groups, portal account. */
export function PassengerPage() {
  const passengerId = Number(useParams().passengerId)
  const { data: p, error, isPending } = usePassenger(passengerId)
  const [isEditing, setEditing] = useState(false)
  const crumbs = (label: string) => [{ label: 'Passengers', href: '/passengers' }, { label }]

  if (isPending) {
    return (
      <Page>
        <PageHeader title="Passenger" breadcrumbs={crumbs('Passenger')} />
      </Page>
    )
  }
  if (!p) {
    const notFound = isApiError(error) && error.code === 'NOT_FOUND'
    return (
      <Page>
        <PageHeader title="Passenger" breadcrumbs={crumbs('Passenger')} />
        {notFound ? (
          <EmptyState title="No passenger with this id" action={<Button label="Find a passenger" href="/passengers" />} />
        ) : (
          <RuleNotice kind="hard" message={toInlineError(error)?.message ?? 'The passenger could not be loaded.'} />
        )}
      </Page>
    )
  }

  return (
    <Page>
      <PageHeader
        breadcrumbs={crumbs(p.fullName)}
        title={p.fullName}
        facts={[
          { label: 'Age', value: p.age },
          { label: 'Groups', value: p.groups.length },
          { label: 'Portal account', value: p.portalAccount ? accountStatus(p.portalAccount).label : EMPTY_VALUE },
        ]}
        actions={<Button label="Edit passenger" onClick={() => setEditing(true)} />}
      />

      <Section title="Profile">
        <MetadataList label={{ position: 'start', width: 200 }}>
          <MetadataListItem label="Date of birth">
            <Text hasTabularNumbers>{`${formatDate(p.dateOfBirth)}, age ${p.age}`}</Text>
          </MetadataListItem>
          <MetadataListItem label="Gender">{GENDER_LABELS[p.gender]}</MetadataListItem>
          <MetadataListItem label="Nationality">{p.nationality}</MetadataListItem>
          <MetadataListItem label="Email">{p.email}</MetadataListItem>
          <MetadataListItem label="Phone">
            <Text hasTabularNumbers>{p.phone}</Text>
          </MetadataListItem>
          <MetadataListItem label="Address">{formatAddress(p)}</MetadataListItem>
        </MetadataList>
      </Section>

      <Section title="Trips and groups">
        <DataTable
          rows={p.groups}
          columns={historyColumns}
          idKey="groupId"
          noun="group"
          empty={<EmptyState title={`${p.firstName} is not in any group yet`} />}
        />
      </Section>

      <PortalAccountSection passenger={p} />

      <PassengerPanel isOpen={isEditing} onClose={() => setEditing(false)} passenger={p} />
    </Page>
  )
}
