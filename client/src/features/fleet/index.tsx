import { useEffect, useMemo, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput'
import { Icon } from '@astryxdesign/core/Icon'
import { Link } from '@astryxdesign/core/Link'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Tab, TabList } from '@astryxdesign/core/TabList'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Lock } from 'lucide-react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import type { DefaultLayout, Ship } from '@care/shared/api'
import { ruleMessage } from '@care/shared/rules'
import { MAX_LEN } from '@care/shared/schema'
import { lucide } from '../../app/nav.ts'
import { toInlineError } from '../../lib/errors.ts'
import { DataTable, EmptyState, fieldStatus, Page, PageHeader, RuleNotice, SidePanel } from '../../ui/index.ts'
import type { DataColumn } from '../../ui/index.ts'
import {
  useCabins,
  useCreateShip,
  useEntertainmentCatalog,
  useEntertainmentUnits,
  useRestaurants,
  useShip,
  useShips,
  useStateroomTypes,
} from './api.ts'
import { cabinValues, draftToValues } from './cabins.ts'
import { CabinsTab } from './CabinsTab.tsx'
import { useDraft } from './draft.ts'
import { mergeOptions } from './options.ts'
import { restaurantDraftValues, restaurantValues } from './restaurants.ts'
import { RestaurantsTab } from './RestaurantsTab.tsx'
import { unitDraftValues, unitKey, unitValues } from './units.ts'
import { UnitsTab } from './UnitsTab.tsx'

const LockIcon = lucide(Lock)

/** `Editable`, or a lock icon with `Locked by Mediterranean Spring 26` (DESIGN.md §Domain statuses). */
function LockState({ ship }: { ship: Ship }) {
  if (!ship.lockedByTrip) return <Text color="primary">Editable</Text>
  return (
    <HStack as="span" gap={1.5} vAlign="center" className="inline-flex">
      <Icon icon={LockIcon} size="sm" color="secondary" />
      <Text color="secondary">Locked by {ship.lockedByTrip.tripName}</Text>
    </HStack>
  )
}

const shipColumns: DataColumn<Ship>[] = [
  { key: 'shipName', header: 'Ship', render: (s) => <Link href={`/fleet/${s.shipId}`}>{s.shipName}</Link> },
  { key: 'cabinCount', header: 'Cabins', numeric: true },
  { key: 'restaurantCount', header: 'Venues', numeric: true },
  { key: 'entertainmentUnitCount', header: 'Entertainment units', numeric: true },
  { key: 'tripCount', header: 'Trips', numeric: true },
  { key: 'locked', header: 'Status', render: (s) => <LockState ship={s} /> },
]

/** Router state handed from New ship to the ship page: the default layout as an unsaved draft. */
type ShipPageState = { draft?: DefaultLayout | null } | null

/** `/fleet` (ADMIN): every ship with its structure counts and lock state, plus New ship. */
export function FleetPage() {
  const ships = useShips()
  const [q, setQ] = useState('')
  const [isNewOpen, setNewOpen] = useState(false)

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (ships.data ?? []).filter((x) => !s || x.shipName.toLowerCase().includes(s))
  }, [ships.data, q])

  const newShip = <Button label="New ship" variant="primary" onClick={() => setNewOpen(true)} />
  const error = toInlineError(ships.error)

  return (
    <Page>
      <PageHeader title="Fleet" actions={newShip} />
      {error ? (
        <RuleNotice kind="hard" message={error.message} />
      ) : (
        <DataTable
          rows={rows}
          columns={shipColumns}
          idKey="shipId"
          noun="ship"
          search={{ value: q, onChange: setQ, label: 'Search ships', placeholder: 'Search ships' }}
          empty={
            ships.isPending ? (
              <EmptyState title="Loading ships" />
            ) : (
              <EmptyState title={q ? 'No ships match the search' : 'No ships yet'} action={q ? undefined : newShip} />
            )
          }
        />
      )}
      <NewShipPanel isOpen={isNewOpen} onClose={() => setNewOpen(false)} />
    </Page>
  )
}

const SHIP_NAME_MAX = MAX_LEN['AK_SHIP.SHIP_NAME']

function NewShipPanel({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const create = useCreateShip()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [fromDefault, setFromDefault] = useState(true)
  const [isChecked, setChecked] = useState(false)

  const nameError = !name.trim()
    ? 'Enter a ship name'
    : name.trim().length > SHIP_NAME_MAX
      ? `Use at most ${SHIP_NAME_MAX} characters`
      : undefined

  const close = () => {
    setName('')
    setFromDefault(true)
    setChecked(false)
    create.reset()
    onClose()
  }

  const submit = () => {
    setChecked(true)
    if (nameError) return
    create.mutate(
      { shipName: name.trim(), fromDefaultLayout: fromDefault },
      {
        onSuccess: (res) => {
          close()
          navigate(`/fleet/${res.ship.shipId}`, { state: { draft: res.draft } satisfies ShipPageState })
        },
      },
    )
  }

  const serverError = toInlineError(create.error)

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={close}
      title="New ship"
      isDirty={name !== '' || !fromDefault}
      primary={{ label: 'Create ship', onSubmit: submit, isLoading: create.isPending }}
    >
      <TextInput
        label="Ship name"
        value={name}
        onChange={setName}
        status={fieldStatus((isChecked ? nameError : undefined) ?? (serverError?.field === 'shipName' ? serverError.message : undefined))}
        data-autofocus
      />
      <CheckboxInput
        label="Start from the default layout"
        description="Adds 360 cabins on decks 5 to 10, 7 entertainment units and 9 restaurants as unsaved rows. Review them on the ship page, then save each tab."
        value={fromDefault}
        onChange={setFromDefault}
      />
      {serverError && serverError.field !== 'shipName' && <RuleNotice kind="hard" message={serverError.message} />}
    </SidePanel>
  )
}

const TABS = [
  { value: 'cabins', label: 'Cabins' },
  { value: 'units', label: 'Entertainment units' },
  { value: 'restaurants', label: 'Restaurants' },
] as const

type ShipTab = (typeof TABS)[number]['value']

/** `/fleet/:shipId` (ADMIN). Keyed by ship so drafts never carry over to another ship. */
export function ShipPage() {
  const { shipId } = useParams()
  return <ShipView key={shipId} shipId={Number(shipId)} />
}

/**
 * W3: cabins, entertainment units and restaurants, each a draft table with one Save.
 * Once a trip references the ship, every tab is read-only and a banner names the trip
 * that locked it (R5).
 */
function ShipView({ shipId }: { shipId: number }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [seed] = useState<DefaultLayout | null>(() => (location.state as ShipPageState)?.draft ?? null)
  const [tab, setTab] = useState<ShipTab>('cabins')

  // The draft lives in this page from here on; drop it from history so a reload doesn't add it twice.
  useEffect(() => {
    if (seed) navigate(location.pathname, { replace: true, state: null })
  }, [seed, navigate, location.pathname])

  const ship = useShip(shipId)
  const cabins = useCabins(shipId)
  const units = useEntertainmentUnits(shipId)
  const restaurants = useRestaurants(shipId)
  const types = useStateroomTypes()
  const entertainment = useEntertainmentCatalog()

  const cabinDraft = useDraft(cabins.data, cabinValues, (c) => String(c.stateroomId), seed?.cabins.map(draftToValues) ?? [])
  const unitDraft = useDraft(units.data, unitValues, unitKey, seed?.entertainmentUnits.map(unitDraftValues) ?? [])
  const restaurantDraft = useDraft(
    restaurants.data,
    restaurantValues,
    (r) => String(r.restaurantId),
    seed?.restaurants.map(restaurantDraftValues) ?? [],
  )

  const typeOptions = useMemo(
    () =>
      mergeOptions(
        types.data?.map((t) => ({ value: String(t.stateroomTypeId), label: t.typeName })),
        (cabins.data ?? []).map((c) => ({ value: String(c.stateroomTypeId), label: c.typeName })),
      ),
    [types.data, cabins.data],
  )
  const entertainmentOptions = useMemo(
    () =>
      mergeOptions(
        entertainment.data?.map((e) => ({ value: String(e.entertainmentId), label: e.entertainmentName })),
        (units.data ?? []).map((u) => ({ value: String(u.entertainmentId), label: u.entertainmentName })),
      ),
    [entertainment.data, units.data],
  )

  const breadcrumbs = [{ label: 'Fleet', href: '/fleet' }, { label: ship.data?.shipName ?? 'Ship' }]

  if (!ship.data) {
    const error = toInlineError(ship.error)
    return (
      <Page>
        <PageHeader title="Ship" breadcrumbs={breadcrumbs} />
        {error && <EmptyState title={error.message} action={<Button label="Back to fleet" href="/fleet" />} />}
      </Page>
    )
  }

  const s = ship.data
  const listError = toInlineError(cabins.error ?? units.error ?? restaurants.error)

  return (
    <Page>
      <VStack gap={4}>
        <PageHeader
          title={s.shipName}
          breadcrumbs={breadcrumbs}
          facts={[
            { label: 'Cabins', value: s.cabinCount },
            { label: 'Venues', value: s.restaurantCount },
            { label: 'Entertainment units', value: s.entertainmentUnitCount },
            { label: 'Status', value: <LockState ship={s} /> },
          ]}
        />
        {s.lockedByTrip && (
          <RuleNotice
            kind="page"
            status="info"
            title={ruleMessage('R5_STRUCTURE_LOCKED', { tripName: s.lockedByTrip.tripName, shipName: s.shipName })}
          />
        )}
        <TabList value={tab} onChange={(v) => setTab(v as ShipTab)} hasDivider>
          {TABS.map((t) => (
            <Tab key={t.value} value={t.value} label={t.label} />
          ))}
        </TabList>
      </VStack>
      {listError && <RuleNotice kind="hard" message={listError.message} />}
      {tab === 'cabins' && <CabinsTab shipId={shipId} draft={cabinDraft} isLocked={s.locked} typeOptions={typeOptions} />}
      {tab === 'units' && (
        <UnitsTab shipId={shipId} draft={unitDraft} isLocked={s.locked} entertainmentOptions={entertainmentOptions} />
      )}
      {tab === 'restaurants' && <RestaurantsTab shipId={shipId} draft={restaurantDraft} isLocked={s.locked} />}
    </Page>
  )
}
