import { useMemo, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Selector } from '@astryxdesign/core/Selector'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import type { Location } from '@care/shared/schema'
import { locationLabel } from '@care/shared/rules'
import { toInlineError } from '../../lib/errors.ts'
import { CabinTag, DataTable, EmptyState, RuleNotice, StatusTag } from '../../ui/index.ts'
import type { DataColumn } from '../../ui/index.ts'
import { BulkAddPanel } from './BulkAddPanel.tsx'
import { useSaveCabins } from './api.ts'
import { blankCabin, cabinErrors, cabinKey, toCabinDraft } from './cabins.ts'
import type { CabinValues, CellError } from './cabins.ts'
import { DraftToolbar } from './DraftToolbar.tsx'
import { cellName, moveBetweenCells, rowStatus } from './draft.ts'
import type { Draft, DraftRow } from './draft.ts'
import { LOCATION_OPTIONS, optionLabel } from './options.ts'
import type { Option } from './options.ts'

type CabinRow = { key: string; pos: number; row: DraftRow<CabinValues> }

const TABLE = 'cabin'

/** W3 Cabins tab: a spreadsheet-style draft table with bulk add; plain text once the ship is locked (R5). */
export function CabinsTab({
  shipId,
  draft,
  isLocked,
  typeOptions,
}: {
  shipId: number
  draft: Draft<CabinValues>
  isLocked: boolean
  typeOptions: Option[]
}) {
  const save = useSaveCabins(shipId)
  const [q, setQ] = useState('')
  const [deck, setDeck] = useState<string | null>(null)
  const [type, setType] = useState<string | null>(null)
  const [location, setLocation] = useState<string | null>(null)
  const [isBulkOpen, setBulkOpen] = useState(false)

  const errors = useMemo(() => (isLocked ? {} : cabinErrors(draft.rows)), [draft.rows, isLocked])
  const rowError = (key: string): string | undefined => errors[key]?.message ?? draft.serverErrors[key]

  const rows: CabinRow[] = useMemo(() => {
    const s = q.trim().toUpperCase()
    return draft.rows
      .filter(
        (r) =>
          r.original === null ||
          ((!s || cabinKey(r.values.cabinNumber).includes(s)) &&
            (!deck || r.values.deck === deck) &&
            (!type || r.values.typeId === type) &&
            (!location || r.values.location === location)),
      )
      .map((row, pos) => ({ key: row.key, pos, row }))
  }, [draft.rows, q, deck, type, location])

  const decks = useMemo(
    () =>
      [...new Set(draft.rows.map((r) => r.values.deck).filter((d) => d.trim() !== ''))]
        .sort((a, b) => Number(a) - Number(b))
        .map((d) => ({ value: d, label: `Deck ${d}` })),
    [draft.rows],
  )

  const byType = useMemo(() => {
    const counts = new Map<string, number>()
    for (const r of draft.rows) if (r.values.typeId) counts.set(r.values.typeId, (counts.get(r.values.typeId) ?? 0) + 1)
    return [...counts].map(([id, n]) => ({ label: optionLabel(typeOptions, id, 'Type'), n })).sort((a, b) => b.n - a.n)
  }, [draft.rows, typeOptions])

  const onSave = () => {
    const batch = draft.toBatch(toCabinDraft, (v) => ({ ...toCabinDraft(v), stateroomId: v.stateroomId! }))
    save.mutate(
      { create: batch.create, update: batch.update },
      { onSuccess: (res) => (res.saved ? undefined : draft.setServerErrors(res.rowErrors, batch.keys)) },
    )
  }

  const cellStatus = (key: string, field: CellError['field']) =>
    errors[key]?.field === field || (field === 'cabinNumber' && draft.serverErrors[key]) ? { type: 'error' as const } : undefined

  const cabinLabel = (r: CabinRow) => (r.row.original ? `cabin ${r.row.original.cabinNumber}` : `new row ${r.pos + 1}`)

  const editColumns: DataColumn<CabinRow>[] = [
    {
      key: 'deck',
      header: 'Deck',
      render: (r) => (
        <TextInput
          size="sm"
          label={`Deck for ${cabinLabel(r)}`}
          isLabelHidden
          inputMode="numeric"
          value={r.row.values.deck}
          onChange={(v) => draft.update(r.key, { deck: v })}
          onKeyDown={(e) => moveBetweenCells(e, TABLE, r.pos, 'deck')}
          htmlName={cellName(TABLE, r.pos, 'deck')}
          status={cellStatus(r.key, 'deck')}
        />
      ),
    },
    {
      key: 'cabin',
      header: 'Cabin',
      render: (r) => (
        <TextInput
          size="sm"
          label={`Number for ${cabinLabel(r)}`}
          isLabelHidden
          value={r.row.values.cabinNumber}
          onChange={(v) => draft.update(r.key, { cabinNumber: v })}
          onKeyDown={(e) => moveBetweenCells(e, TABLE, r.pos, 'cabin')}
          htmlName={cellName(TABLE, r.pos, 'cabin')}
          status={cellStatus(r.key, 'cabinNumber')}
        />
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (r) => (
        <Selector
          size="sm"
          label={`Type for ${cabinLabel(r)}`}
          isLabelHidden
          placeholder="Pick a type"
          options={typeOptions}
          value={r.row.values.typeId ?? undefined}
          onChange={(v) => draft.update(r.key, { typeId: v })}
          status={cellStatus(r.key, 'typeId')}
        />
      ),
    },
    {
      key: 'location',
      header: 'Location',
      render: (r) => (
        <Selector
          size="sm"
          label={`Location for ${cabinLabel(r)}`}
          isLabelHidden
          placeholder="Pick a location"
          options={LOCATION_OPTIONS}
          value={r.row.values.location ?? undefined}
          onChange={(v) => draft.update(r.key, { location: v as Location })}
          status={cellStatus(r.key, 'location')}
        />
      ),
    },
    { key: 'status', header: 'Status', render: (r) => <RowState status={rowStatus(r.row)} error={rowError(r.key)} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) =>
        r.row.original === null ? <Button size="sm" variant="ghost" label="Remove new row" onClick={() => draft.removeNew(r.key)} /> : null,
    },
  ]

  const readColumns: DataColumn<CabinRow>[] = [
    { key: 'deck', header: 'Deck', numeric: true, render: (r) => r.row.values.deck },
    { key: 'cabin', header: 'Cabin', render: (r) => <CabinTag number={r.row.values.cabinNumber} /> },
    { key: 'type', header: 'Type', render: (r) => optionLabel(typeOptions, r.row.values.typeId, 'Type') },
    { key: 'location', header: 'Location', render: (r) => (r.row.values.location ? locationLabel(r.row.values.location) : null) },
  ]

  const existing = useMemo(() => new Set(draft.rows.map((r) => cabinKey(r.values.cabinNumber))), [draft.rows])

  return (
    <VStack gap={3}>
      {!isLocked && (
        <DraftToolbar
          changes={draft.changes}
          invalidRows={Object.keys(errors).length}
          isSaving={save.isPending}
          saveError={toInlineError(save.error)?.message ?? null}
          onDiscard={draft.discard}
          onSave={onSave}
        >
          <Button label="Bulk add" onClick={() => setBulkOpen(true)} />
          <Button label="Add row" onClick={() => draft.add([blankCabin()])} />
        </DraftToolbar>
      )}
      <DataTable
        rows={rows}
        columns={isLocked ? readColumns : editColumns}
        idKey="key"
        noun="cabin"
        search={{ value: q, onChange: setQ, label: 'Search cabins', placeholder: 'Search cabin' }}
        filters={
          <>
            <Selector label="Deck" isLabelHidden size="sm" placeholder="All decks" hasClear value={deck} onChange={setDeck} options={decks} />
            <Selector label="Type" isLabelHidden size="sm" placeholder="All types" hasClear value={type} onChange={setType} options={typeOptions} />
            <Selector
              label="Location"
              isLabelHidden
              size="sm"
              placeholder="All locations"
              hasClear
              value={location}
              onChange={setLocation}
              options={LOCATION_OPTIONS}
            />
          </>
        }
        empty={
          <EmptyState
            title={draft.rows.length === 0 ? 'No cabins on this ship yet' : 'No cabins match the filters'}
            action={!isLocked && draft.rows.length === 0 ? <Button label="Bulk add" variant="primary" onClick={() => setBulkOpen(true)} /> : undefined}
          />
        }
      />
      {byType.length > 0 && (
        <HStack gap={6} wrap="wrap" vAlign="center">
          <Text type="label" color="secondary">
            By type
          </Text>
          {byType.map((t) => (
            <HStack key={t.label} gap={2} vAlign="center">
              <Text color="secondary">{t.label}</Text>
              <Text hasTabularNumbers>{t.n}</Text>
            </HStack>
          ))}
        </HStack>
      )}
      {!isLocked && (
        <BulkAddPanel
          isOpen={isBulkOpen}
          onClose={() => setBulkOpen(false)}
          existing={existing}
          typeOptions={typeOptions}
          onAdd={(values) => {
            draft.add(values)
            setBulkOpen(false)
          }}
        />
      )}
    </VStack>
  )
}

/** "New" / "Changed" for draft rows, or the row's problem in error text. */
export function RowState({ status, error }: { status: 'new' | 'changed' | 'saved'; error?: string }) {
  if (error) return <RuleNotice kind="hard" message={error} />
  if (status === 'new') return <StatusTag tone="info" label="New" />
  if (status === 'changed') return <StatusTag tone="info" label="Changed" />
  return null
}
