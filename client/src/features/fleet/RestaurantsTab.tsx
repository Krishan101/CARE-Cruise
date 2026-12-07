import { useMemo } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Selector } from '@astryxdesign/core/Selector'
import { VStack } from '@astryxdesign/core/Stack'
import { TextInput } from '@astryxdesign/core/TextInput'
import type { RestaurantCategory } from '@care/shared/schema'
import { toInlineError } from '../../lib/errors.ts'
import { DataTable, EMPTY_VALUE, EmptyState } from '../../ui/index.ts'
import type { DataColumn } from '../../ui/index.ts'
import { useSaveRestaurants } from './api.ts'
import { RowState } from './CabinsTab.tsx'
import { DraftToolbar } from './DraftToolbar.tsx'
import { cellName, moveBetweenCells, rowStatus } from './draft.ts'
import type { Draft, DraftRow } from './draft.ts'
import { CATEGORY_OPTIONS, categoryLabel } from './options.ts'
import { blankRestaurant, restaurantError, toRestaurantDraft } from './restaurants.ts'
import type { Field, RestaurantValues } from './restaurants.ts'

type RestaurantRow = { key: string; pos: number; row: DraftRow<RestaurantValues> }

const TABLE = 'restaurant'


/** Restaurants tab: same draft table as cabins, without bulk add. Cuisine is for specialty restaurants only. */
export function RestaurantsTab({ shipId, draft, isLocked }: { shipId: number; draft: Draft<RestaurantValues>; isLocked: boolean }) {
  const save = useSaveRestaurants(shipId)

  const errors = useMemo(() => {
    const out: Record<string, { field: Field; message: string }> = {}
    if (isLocked) return out
    for (const r of draft.rows) {
      const e = rowStatus(r) === 'saved' ? null : restaurantError(r.values)
      if (e) out[r.key] = e
    }
    return out
  }, [draft.rows, isLocked])

  const rows: RestaurantRow[] = draft.rows.map((row, pos) => ({ key: row.key, pos, row }))
  const label = (r: RestaurantRow) => (r.row.original ? r.row.original.name : `new row ${r.pos + 1}`)
  const status = (r: RestaurantRow, field: Field) => (errors[r.key]?.field === field ? { type: 'error' as const } : undefined)

  const onSave = () => {
    const batch = draft.toBatch(toRestaurantDraft, (v) => ({ ...toRestaurantDraft(v), restaurantId: v.restaurantId! }))
    save.mutate(
      { create: batch.create, update: batch.update },
      { onSuccess: (res) => (res.saved ? undefined : draft.setServerErrors(res.rowErrors, batch.keys)) },
    )
  }

  const textCell = (field: 'name' | 'cuisine' | 'floor' | 'openTime' | 'closeTime' | 'servesDesc', header: string, extra?: { numeric?: boolean; placeholder?: string }): DataColumn<RestaurantRow> => ({
    key: field,
    header,
    render: (r) => (
      <TextInput
        size="sm"
        label={`${header} for ${label(r)}`}
        isLabelHidden
        inputMode={extra?.numeric ? 'numeric' : undefined}
        placeholder={extra?.placeholder}
        value={r.row.values[field]}
        onChange={(v) => draft.update(r.key, { [field]: v })}
        onKeyDown={(e) => moveBetweenCells(e, TABLE, r.pos, field)}
        htmlName={cellName(TABLE, r.pos, field)}
        status={status(r, field)}
      />
    ),
  })

  const cuisineCell = textCell('cuisine', 'Cuisine')
  const editColumns: DataColumn<RestaurantRow>[] = [
    textCell('name', 'Name'),
    {
      key: 'category',
      header: 'Category',
      render: (r) => (
        <Selector
          size="sm"
          label={`Category for ${label(r)}`}
          isLabelHidden
          placeholder="Pick a category"
          options={CATEGORY_OPTIONS}
          value={r.row.values.category ?? undefined}
          onChange={(v) => draft.update(r.key, v === 'SPECIALTY' ? { category: v } : { category: v as RestaurantCategory, cuisine: '' })}
          status={status(r, 'category')}
        />
      ),
    },
    { ...cuisineCell, render: (r) => (r.row.values.category === 'SPECIALTY' ? cuisineCell.render!(r) : EMPTY_VALUE) },
    textCell('floor', 'Floor', { numeric: true }),
    textCell('openTime', 'Opens', { placeholder: 'HH:MM:SS' }),
    textCell('closeTime', 'Closes', { placeholder: 'HH:MM:SS' }),
    textCell('servesDesc', 'Serves (optional)'),
    { key: 'status', header: 'Status', render: (r) => <RowState status={rowStatus(r.row)} error={errors[r.key]?.message ?? draft.serverErrors[r.key]} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) =>
        r.row.original === null ? <Button size="sm" variant="ghost" label="Remove new row" onClick={() => draft.removeNew(r.key)} /> : null,
    },
  ]

  const readColumns: DataColumn<RestaurantRow>[] = [
    { key: 'name', header: 'Name', render: (r) => r.row.values.name },
    { key: 'category', header: 'Category', render: (r) => (r.row.values.category ? categoryLabel(r.row.values.category) : null) },
    { key: 'cuisine', header: 'Cuisine', render: (r) => r.row.values.cuisine || EMPTY_VALUE },
    { key: 'floor', header: 'Floor', numeric: true, render: (r) => r.row.values.floor },
    { key: 'hours', header: 'Hours', render: (r) => `${r.row.values.openTime.slice(0, 5)} to ${r.row.values.closeTime.slice(0, 5)}` },
    { key: 'serves', header: 'Serves', render: (r) => r.row.values.servesDesc || EMPTY_VALUE },
  ]

  const addRow = () => draft.add([blankRestaurant()])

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
          <Button label="Add row" onClick={addRow} />
        </DraftToolbar>
      )}
      <DataTable
        rows={rows}
        columns={isLocked ? readColumns : editColumns}
        idKey="key"
        noun="restaurant"
        empty={
          <EmptyState
            title="No restaurants on this ship yet"
            action={isLocked ? undefined : <Button label="Add row" variant="primary" onClick={addRow} />}
          />
        }
      />
    </VStack>
  )
}
