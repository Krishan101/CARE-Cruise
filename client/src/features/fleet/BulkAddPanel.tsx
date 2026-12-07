import { useState } from 'react'
import { Selector } from '@astryxdesign/core/Selector'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import type { Location } from '@care/shared/schema'
import { plural } from '@care/shared/rules'
import { fieldStatus, optionalLabel, RuleNotice, SidePanel } from '../../ui/index.ts'
import { andList, bulkNumbers, cabinKey, previewList } from './cabins.ts'
import type { BulkRange, CabinValues } from './cabins.ts'
import { LOCATION_OPTIONS } from './options.ts'
import type { Option } from './options.ts'

const EMPTY: BulkRange = { deck: '', from: '', to: '', step: '' }

/**
 * W3 Bulk add: a number range on one deck with an optional step, one type and one
 * location. Previews the list, skips numbers already in the table, and adds the rest
 * to the draft as new rows (nothing is saved here).
 */
export function BulkAddPanel({
  isOpen,
  onClose,
  existing,
  typeOptions,
  onAdd,
}: {
  isOpen: boolean
  onClose: () => void
  /** Cabin numbers already in the table (saved and draft), as `cabinKey`. */
  existing: Set<string>
  typeOptions: Option[]
  onAdd: (rows: CabinValues[]) => void
}) {
  const [range, setRange] = useState<BulkRange>(EMPTY)
  const [typeId, setTypeId] = useState<string | null>(null)
  const [location, setLocation] = useState<Location | null>(null)
  const [isChecked, setChecked] = useState(false)

  const set = (patch: Partial<BulkRange>) => setRange((r) => ({ ...r, ...patch }))
  const result = bulkNumbers(range)
  const numbers = 'numbers' in result ? result.numbers : []
  const skipped = numbers.filter((n) => existing.has(cabinKey(n)))
  const toAdd = numbers.filter((n) => !existing.has(cabinKey(n)))
  const rangeError = 'error' in result ? result : null
  const isDirty = range !== EMPTY || typeId !== null || location !== null

  const errorFor = (field: keyof BulkRange) => (isChecked && rangeError?.field === field ? rangeError.error : undefined)

  const close = () => {
    setRange(EMPTY)
    setTypeId(null)
    setLocation(null)
    setChecked(false)
    onClose()
  }

  const submit = () => {
    setChecked(true)
    if (rangeError || !typeId || !location || toAdd.length === 0) return
    onAdd(toAdd.map((n) => ({ stateroomId: null, deck: range.deck.trim(), cabinNumber: n, typeId, location })))
    close()
  }

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={close}
      title="Bulk add cabins"
      isDirty={isDirty}
      primary={{ label: toAdd.length > 0 ? `Add ${plural(toAdd.length, 'cabin')}` : 'Add cabins', onSubmit: submit, isDisabled: numbers.length > 0 && toAdd.length === 0 }}
    >
      <TextInput label="Deck" inputMode="numeric" value={range.deck} onChange={(v) => set({ deck: v })} status={fieldStatus(errorFor('deck'))} data-autofocus />
      <HStack gap={3} vAlign="start">
        <TextInput label="First cabin number" inputMode="numeric" value={range.from} onChange={(v) => set({ from: v })} status={fieldStatus(errorFor('from'))} />
        <TextInput label="Last cabin number" inputMode="numeric" value={range.to} onChange={(v) => set({ to: v })} status={fieldStatus(errorFor('to'))} />
      </HStack>
      <TextInput
        label={optionalLabel('Step', true)}
        description="2 adds every other number, for one side of a corridor."
        inputMode="numeric"
        value={range.step}
        onChange={(v) => set({ step: v })}
        status={fieldStatus(errorFor('step'))}
      />
      <Selector
        label="Type"
        placeholder="Pick a type"
        options={typeOptions}
        value={typeId ?? undefined}
        onChange={setTypeId}
        status={fieldStatus(isChecked && !typeId ? 'Pick a stateroom type' : undefined)}
      />
      <Selector
        label="Location"
        placeholder="Pick a location"
        options={LOCATION_OPTIONS}
        value={location ?? undefined}
        onChange={(v) => setLocation(v as Location)}
        status={fieldStatus(isChecked && !location ? 'Pick a location' : undefined)}
      />
      {numbers.length > 0 && (
        <VStack gap={1}>
          <Text hasTabularNumbers>
            {plural(numbers.length, 'cabin')}: {previewList(numbers)}
          </Text>
          {skipped.length > 0 && skipped.length < numbers.length && (
            <RuleNotice
              kind="soft"
              message={
                skipped.length <= 5
                  ? `${andList(skipped)} already ${skipped.length === 1 ? 'exists' : 'exist'}; ${skipped.length === 1 ? "it'll" : "they'll"} be skipped`
                  : `${skipped.length} of these numbers already exist; they'll be skipped`
              }
            />
          )}
          {skipped.length > 0 && skipped.length === numbers.length && (
            <RuleNotice kind="hard" message="Every number in this range is already on this ship" />
          )}
        </VStack>
      )}
    </SidePanel>
  )
}
