import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Divider } from '@astryxdesign/core/Divider'
import { Heading } from '@astryxdesign/core/Heading'
import { Link } from '@astryxdesign/core/Link'
import { Selector } from '@astryxdesign/core/Selector'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import {
  BalanceTag,
  CabinTag,
  DataTable,
  DateRange,
  DateTime,
  EmptyState,
  FormField,
  KeyHint,
  Money,
  Page,
  PageHeader,
  RuleNotice,
  SidePanel,
  StatusTag,
  fieldStatus,
} from '../ui/index.ts'
import type { DataColumn } from '../ui/index.ts'
import { WorkspaceFrame } from './GroupWorkspace.tsx'

// Sample data: the Patel family from DESIGN.md W1 (Mediterranean Spring 26, Aurora).

interface Member extends Record<string, unknown> {
  id: number
  name: string
  lastName: string
  age: number
  isLead: boolean
  email: string
  phone: string
  cabin: string
}

const MEMBERS: Member[] = [
  { id: 1, name: 'Priya Patel', lastName: 'Patel', age: 41, isLead: true, email: 'priya.patel@mail.com', phone: '+44 7700 900123', cabin: '742' },
  { id: 2, name: 'Raj Patel', lastName: 'Patel', age: 43, isLead: false, email: 'raj.patel@mail.com', phone: '+44 7700 900456', cabin: '742' },
  { id: 3, name: 'Anya Patel', lastName: 'Patel', age: 15, isLead: false, email: 'anya.patel@mail.com', phone: '+44 7700 900234', cabin: '744' },
  { id: 4, name: 'Mia Patel', lastName: 'Patel', age: 4, isLead: false, email: 'mia.patel@mail.com', phone: '+44 7700 900235', cabin: '742' },
  { id: 5, name: 'Kamala Shah', lastName: 'Shah', age: 71, isLead: false, email: 'k.shah@mail.com', phone: '+44 7700 900789', cabin: '744' },
]

interface Cabin extends Record<string, unknown> {
  number: string
  deck: number
  type: string
  location: string
  beds: string
  perNight: number
  nights: number
  total: number
}

const CABINS: Cabin[] = [
  { number: '742', deck: 7, type: 'Balcony', location: 'Right', beds: '2 of 2 beds', perNight: 310, nights: 7, total: 2170 },
  { number: '744', deck: 7, type: 'Ocean view', location: 'Left', beds: '2 of 2 beds', perNight: 240, nights: 7, total: 1680 },
]

interface Reservation extends Record<string, unknown> {
  id: number
  activity: string
  when: string
  guests: string
  fee: number
  total: number
}

const RESERVATIONS: Reservation[] = [
  { id: 1, activity: 'Spa thermal suite', when: '2026-04-14T10:00:00', guests: '2 of 5', fee: 45, total: 90 },
  { id: 2, activity: 'Climbing wall', when: '2026-04-15T16:00:00', guests: '3 of 5', fee: 0, total: 0 },
]

interface Payment extends Record<string, unknown> {
  id: number
  date: string
  method: string
  amount: number
}

const PAYMENTS: Payment[] = [
  { id: 1, date: '2026-01-12', method: 'Credit', amount: 1500 },
  { id: 2, date: '2026-03-02', method: 'Credit', amount: 2000 },
]

const STATEMENT: { group: string; lines: { cabin?: string; text: string; amount: number }[] }[] = [
  {
    group: 'Cabins',
    lines: [
      { cabin: '742', text: 'Balcony, $310.00 × 7 nights', amount: 2170 },
      { cabin: '742', text: 'Extra guests, $20.00 × 2 guests × 7 nights', amount: 280 },
      { cabin: '744', text: 'Ocean view, $240.00 × 7 nights', amount: 1680 },
    ],
  },
  {
    group: 'Packages',
    lines: [
      { text: 'Drinks classic, $55.00 × 7 nights × 2 guests', amount: 770 },
      { text: 'Wi-Fi trip, $89.00 × 1 guest', amount: 89 },
    ],
  },
  {
    group: 'Entertainment',
    lines: [
      { text: 'Spa thermal suite, $45.00 × 2 guests', amount: 90 },
      { text: 'Climbing wall, $0.00 × 3 guests', amount: 0 },
    ],
  },
]

const PATEL_BALANCE = { balance: 1579, status: 'OWING' as const }

const memberColumns: DataColumn<Member>[] = [
  { key: 'name', header: 'Name', render: (m) => <Link href="#members">{m.name}</Link> },
  { key: 'age', header: 'Age', numeric: true },
  { key: 'isLead', header: 'Lead', render: (m) => (m.isLead ? 'Lead' : '') },
  { key: 'email', header: 'Email' },
  { key: 'phone', header: 'Phone' },
  { key: 'cabin', header: 'Cabin', render: (m) => <CabinTag number={m.cabin} /> },
]

const cabinColumns: DataColumn<Cabin>[] = [
  { key: 'number', header: 'Cabin', render: (c) => <CabinTag number={c.number} /> },
  { key: 'deck', header: 'Deck', numeric: true },
  { key: 'type', header: 'Type' },
  { key: 'location', header: 'Location' },
  { key: 'beds', header: 'Beds', render: (c) => <Text color="secondary">{c.beds}</Text> },
  { key: 'perNight', header: 'Per night', numeric: true, render: (c) => <Money value={c.perNight} /> },
  { key: 'nights', header: 'Nights', numeric: true },
  { key: 'total', header: 'Total', numeric: true, render: (c) => <Money value={c.total} /> },
]

const reservationColumns: DataColumn<Reservation>[] = [
  { key: 'activity', header: 'Activity' },
  { key: 'when', header: 'When', render: (r) => <DateTime value={r.when} /> },
  { key: 'guests', header: 'Guests', numeric: true },
  { key: 'fee', header: 'Fee each', numeric: true, render: (r) => <Money value={r.fee} /> },
  { key: 'total', header: 'Total', numeric: true, render: (r) => <Money value={r.total} /> },
]

const paymentColumns: DataColumn<Payment>[] = [
  { key: 'date', header: 'Date', render: (p) => <DateTime value={p.date} /> },
  { key: 'method', header: 'Method' },
  { key: 'amount', header: 'Amount', numeric: true, render: (p) => <Money value={p.amount} /> },
]

const PATEL_FACTS = [
  { label: 'Lead', value: 'Priya Patel' },
  { label: 'Members', value: 5 },
  { label: 'Cabins', value: 2 },
  { label: 'Balance', value: <BalanceTag balance={PATEL_BALANCE} /> },
]

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <VStack as="section" gap={3}>
      <Heading level={4} accessibilityLevel={2}>
        {title}
      </Heading>
      {children}
    </VStack>
  )
}

function Statement() {
  const charges = STATEMENT.flatMap((g) => g.lines).reduce((s, l) => s + l.amount, 0)
  const paid = PAYMENTS.reduce((s, p) => s + p.amount, 0)
  const row = (label: ReactNode, amount: number, key: string) => (
    <HStack key={key} gap={4} hAlign="between" vAlign="center">
      {label}
      <Money value={amount} />
    </HStack>
  )
  return (
    <VStack gap={3} maxWidth={720}>
      {STATEMENT.map((g) => (
        <VStack key={g.group} gap={1}>
          <Text type="label">{g.group}</Text>
          {g.lines.map((l, i) =>
            row(
              <HStack gap={2} vAlign="center" paddingInlineStart={4}>
                {l.cabin && <CabinTag number={l.cabin} />}
                <Text color="secondary">{l.text}</Text>
              </HStack>,
              l.amount,
              `${g.group}-${i}`,
            ),
          )}
        </VStack>
      ))}
      <Divider />
      <VStack gap={1}>
        {row(<Text type="label">Charges</Text>, charges, 'charges')}
        {row(<Text type="label">Payments</Text>, -paid, 'payments')}
        <HStack gap={4} hAlign="between" vAlign="center">
          <Heading level={3} accessibilityLevel={3}>
            Balance owing
          </Heading>
          <Heading level={1} accessibilityLevel={3}>
            <Money value={charges - paid} />
          </Heading>
        </HStack>
      </VStack>
    </VStack>
  )
}

/** `/dev/ui` (dev builds, ADMIN): every UI-kit component with the Patel family sample. */
export function DevUiPage() {
  const [q, setQ] = useState('')
  const [cabinFilter, setCabinFilter] = useState<string | null>(null)
  const [panelOpen, setPanelOpen] = useState(false)
  const [firstName, setFirstName] = useState('')
  const [email, setEmail] = useState('')
  const [deck, setDeck] = useState('')

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    return MEMBERS.filter((m) => (!s || m.name.toLowerCase().includes(s) || m.email.includes(s)) && (!cabinFilter || m.cabin === cabinFilter)).sort(
      (a, b) => a.lastName.localeCompare(b.lastName) || a.name.localeCompare(b.name),
    )
  }, [q, cabinFilter])

  const dirty = firstName !== '' || email !== ''

  return (
    <Page>
      <PageHeader
        breadcrumbs={[{ label: 'Groups', href: '/dev/ui' }, { label: 'Patel family' }]}
        title="Patel family"
        facts={PATEL_FACTS}
        actions={
          <>
            <Button label="Open workspace sample" href="/dev/ui/workspace" />
            <Button label="New passenger" variant="primary" onClick={() => setPanelOpen(true)} />
          </>
        }
      />

      <Block title="DataTable">
        <DataTable
          rows={rows}
          columns={memberColumns}
          idKey="id"
          noun="member"
          search={{ value: q, onChange: setQ, label: 'Search members', placeholder: 'Search members' }}
          filters={
            <Selector
              label="Cabin"
              isLabelHidden
              size="sm"
              placeholder="All cabins"
              hasClear
              value={cabinFilter}
              onChange={setCabinFilter}
              options={[
                { value: '742', label: 'Cabin 742' },
                { value: '744', label: 'Cabin 744' },
              ]}
            />
          }
          empty={<EmptyState title="No members match the search" />}
        />
        <DataTable rows={CABINS} columns={cabinColumns} idKey="number" noun="cabin" />
        <DataTable
          rows={[] as Cabin[]}
          columns={cabinColumns}
          idKey="number"
          noun="cabin"
          empty={<EmptyState title="No cabins booked for this group yet" action={<Button label="Book cabin" variant="primary" />} />}
        />
      </Block>

      <Block title="Money, DateTime and CabinTag">
        <HStack gap={8} wrap="wrap" vAlign="center">
          <Money value={1240} />
          <Money value={-50} />
          <Money value={null} />
          <DateTime value="2026-04-12" />
          <DateTime value="2026-04-12T17:00:00" />
          <DateRange start="2026-04-12T17:00:00" end="2026-04-19T06:00:00" />
          <CabinTag number="742" />
          <CabinTag number={1204} />
        </HStack>
      </Block>

      <Block title="StatusTag">
        <HStack gap={8} wrap="wrap" vAlign="center">
          <StatusTag tone="gray" label="Upcoming" />
          <StatusTag tone="success" label="Sailing" />
          <StatusTag tone="success" label="Active" />
          <StatusTag tone="gray" label="Inactive" />
          <StatusTag tone="warning" label="Password reset pending" />
          <BalanceTag balance={PATEL_BALANCE} />
          <BalanceTag balance={{ balance: 0, status: 'PAID' }} />
          <BalanceTag balance={{ balance: -50, status: 'CREDIT' }} />
        </HStack>
      </Block>

      <Block title="RuleNotice">
        <VStack gap={1} maxWidth={480}>
          <Button label="Add member" isDisabled />
          <RuleNotice kind="hard" message="Ana Ruiz is already in Garcia party on this trip" />
        </VStack>
        <VStack gap={1} maxWidth={480}>
          <Button label="Save itinerary" variant="primary" />
          <RuleNotice kind="soft" message="4 groups are booked on this trip. Changing the nights from 7 to 8 changes their statements." />
        </VStack>
        <RuleNotice kind="page" status="info" title="Check-in and charged fees wait on a schema change (B1)." />
      </Block>

      <Block title="FormField">
        <VStack gap={4} maxWidth={400}>
          <FormField label="Deck" inputID="dev-deck" help="Decks are numbered from 1 at the waterline." error={deck && !/^\d+$/.test(deck) ? 'Enter a whole number.' : undefined}>
            <TextInput label="Deck" isLabelHidden value={deck} onChange={setDeck} />
          </FormField>
          <TextInput label="Phone (optional)" value="" description="Include the country code." />
          <TextInput label="Email" value="priya.patel@mail.com" status={fieldStatus('A passenger with this email already exists: Priya Patel.')} />
        </VStack>
      </Block>

      <Block title="KeyHint">
        <HStack gap={6} wrap="wrap" vAlign="center">
          <HStack gap={2} vAlign="center">
            <KeyHint keys="mod+k" />
            <Text color="secondary">Command bar</Text>
          </HStack>
          <HStack gap={2} vAlign="center">
            <KeyHint keys="/" />
            <Text color="secondary">Search this page</Text>
          </HStack>
          <HStack gap={2} vAlign="center">
            <KeyHint keys="n" />
            <Text color="secondary">New</Text>
          </HStack>
          <HStack gap={2} vAlign="center">
            <KeyHint keys="esc" />
            <Text color="secondary">Close panel</Text>
          </HStack>
        </HStack>
      </Block>

      <Block title="EmptyState">
        <EmptyState title="No groups on this trip yet" action={<Button label="New group" variant="primary" />} />
      </Block>

      <SidePanel
        isOpen={panelOpen}
        onClose={() => {
          setPanelOpen(false)
          setFirstName('')
          setEmail('')
        }}
        title="New passenger"
        isDirty={dirty}
        primary={{ label: 'Create passenger', onSubmit: () => setPanelOpen(false), isDisabled: !firstName || !email }}
      >
        <TextInput label="First name" value={firstName} onChange={setFirstName} data-autofocus />
        <TextInput label="Email" type="email" value={email} onChange={setEmail} description="Also the passenger's portal username." />
        <RuleNotice kind="soft" message="Type in a field, then press Esc to see the discard confirmation." />
      </SidePanel>
    </Page>
  )
}

/** `/dev/ui/workspace` (dev builds, ADMIN): the group workspace frame filled with the Patel sample. */
export function DevWorkspacePage() {
  return (
    <WorkspaceFrame
      title="Patel family"
      breadcrumbs={[{ label: 'UI kit', href: '/dev/ui' }, { label: 'Patel family' }]}
      facts={PATEL_FACTS}
      actions={<Button label="Record payment" variant="primary" href="#payments" />}
      sections={[
        { id: 'members', label: 'Members', count: 5, content: <DataTable rows={MEMBERS} columns={memberColumns} idKey="id" noun="member" /> },
        { id: 'cabins', label: 'Cabins', count: 2, content: <DataTable rows={CABINS} columns={cabinColumns} idKey="number" noun="cabin" /> },
        { id: 'occupancy', label: 'Occupancy', content: <EmptyState title="Occupancy arrives with S9" /> },
        { id: 'packages', label: 'Packages', count: 3, content: <EmptyState title="Packages arrive with S10" /> },
        {
          id: 'entertainment',
          label: 'Entertainment',
          count: 2,
          content: (
            <VStack gap={3}>
              <RuleNotice kind="page" status="info" title="Check-in and charged fees wait on a schema change (B1)." />
              <DataTable rows={RESERVATIONS} columns={reservationColumns} idKey="id" noun="reservation" />
            </VStack>
          ),
        },
        { id: 'payments', label: 'Payments', count: 2, content: <DataTable rows={PAYMENTS} columns={paymentColumns} idKey="id" noun="payment" /> },
        { id: 'statement', label: 'Statement', content: <Statement /> },
      ]}
    />
  )
}
