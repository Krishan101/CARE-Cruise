import { useMemo } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Selector } from '@astryxdesign/core/Selector'
import { VStack } from '@astryxdesign/core/Stack'
import { TextInput } from '@astryxdesign/core/TextInput'
import { toInlineError } from '../../lib/errors.ts'
import { DataTable, EmptyState } from '../../ui/index.ts'
import type { DataColumn } from '../../ui/index.ts'
import { useSaveEntertainmentUnits } from './api.ts'
import { RowState } from './CabinsTab.tsx'
import { DraftToolbar } from './DraftToolbar.tsx'
import { cellName, moveBetweenCells, rowStatus } from './draft.ts'
import type { Draft, DraftRow } from './draft.ts'
import { optionLabel } from './options.ts'
import { toUnitDraft, unitError } from './units.ts'
import type { UnitValues } from './units.ts'
import type { Option } from './options.ts'

type UnitRow = { key: string; pos: number; row: DraftRow<UnitValues> }

const TABLE = 'unit'


/** Entertainment units tab: same draft table as cabins, without bulk add. */
export function UnitsTab({
  shipId,
  draft,
  isLocked,
  entertainmentOptions,
}: {
  shipId: number
  draft: Draft<UnitValues>
  isLocked: boolean
  entertainmentOptions: Option[]
}) {
  const save = useSaveEntertainmentUnits(shipId)

  const errors = useMemo(() => {
    const out: Record<string, NonNullable<ReturnType<typeof unitError>>> = {}
    if (isLocked) return out
    for (const r of draft.rows) {
      const e = rowStatus(r) === 'saved' ? null : unitError(r.values)
      if (e) out[r.key] = e
    }
    return out
  }, [draft.rows, isLocked])

  const rows: UnitRow[] = draft.rows.map((row, pos) => ({ key: row.key, pos, row }))
  const name = (v: UnitValues) => optionLabel(entertainmentOptions, v.entertainmentId, 'Entertainment')
  const unitLabel = (r: UnitRow) => (r.row.original ? `${name(r.row.values)} unit ${r.row.values.unitSeq}` : `new row ${r.pos + 1}`)

  const onSave = () => {
    const batch = draft.toBatch(toUnitDraft, (v) => ({ ...toUnitDraft(v), unitSeq: v.unitSeq! }))
    save.mutate(
      { create: batch.create, update: batch.update },
      { onSuccess: (res) => (res.saved ? undefined : draft.setServerErrors(res.rowErrors, batch.keys)) },
    )
  }

  const unitText = (r: UnitRow) => (r.row.values.unitSeq === null ? 'Assigned on save' : String(r.row.values.unitSeq))

  const editColumns: DataColumn<UnitRow>[] = [
    {
      key: 'entertainment',
      header: 'Entertainment',
      render: (r) =>
        r.row.original === null ? (
          <Selector
            size="sm"
            label={`Entertainment for ${unitLabel(r)}`}
            isLabelHidden
            placeholder="Pick an entertainment"
            options={entertainmentOptions}
            value={r.row.values.entertainmentId ?? undefined}
            onChange={(v) => draft.update(r.key, { entertainmentId: v })}
            status={errors[r.key]?.field === 'entertainmentId' ? { type: 'error' } : undefined}
          />
        ) : (
          name(r.row.values)
        ),
    },
    { key: 'unit', header: 'Unit', render: unitText },
    {
      key: 'floor',
      header: 'Floor',
      render: (r) => (
        <TextInput
          size="sm"
          label={`Floor for ${unitLabel(r)}`}
          isLabelHidden
          inputMode="numeric"
          value={r.row.values.floor}
          onChange={(v) => draft.update(r.key, { floor: v })}
          onKeyDown={(e) => moveBetweenCells(e, TABLE, r.pos, 'floor')}
          htmlName={cellName(TABLE, r.pos, 'floor')}
          status={errors[r.key]?.field === 'floor' ? { type: 'error' } : undefined}
        />
      ),
    },
    { key: 'status', header: 'Status', render: (r) => <RowState status={rowStatus(r.row)} error={errors[r.key]?.message ?? draft.serverErrors[r.key]} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) =>
        r.row.original === null ? <Button size="sm" variant="ghost" label="Remove new row" onClick={() => draft.removeNew(r.key)} /> : null,
    },
  ]

  const readColumns: DataColumn<UnitRow>[] = [
    { key: 'entertainment', header: 'Entertainment', render: (r) => name(r.row.values) },
    { key: 'unit', header: 'Unit', numeric: true, render: unitText },
    { key: 'floor', header: 'Floor', numeric: true, render: (r) => r.row.values.floor },
  ]

  const addRow = () => draft.add([{ entertainmentId: null, unitSeq: null, floor: '' }])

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
        noun="entertainment unit"
        empty={
          <EmptyState
            title="No entertainment units on this ship yet"
            action={isLocked ? undefined : <Button label="Add row" variant="primary" onClick={addRow} />}
          />
        }
      />
    </VStack>
  )
}
