import type { ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { plural } from '@care/shared/rules'
import { RuleNotice } from '../../ui/index.ts'
import { saveLabel } from './draft.ts'

/**
 * Actions for a draft tab (W3): the tab's add buttons, Discard, and one primary
 * "Save N changes". Save is disabled while any row has a problem, with the reason under it.
 */
export function DraftToolbar({
  children,
  changes,
  invalidRows,
  isSaving,
  saveError,
  onDiscard,
  onSave,
}: {
  children: ReactNode
  changes: number
  invalidRows: number
  isSaving: boolean
  saveError: string | null
  onDiscard: () => void
  onSave: () => void
}) {
  return (
    <VStack gap={1}>
      <HStack gap={2} hAlign="end" vAlign="center" wrap="wrap">
        {children}
        <Button label="Discard" isDisabled={changes === 0 || isSaving} onClick={onDiscard} />
        <Button
          label={changes === 0 ? 'Save changes' : saveLabel(changes)}
          variant="primary"
          isDisabled={changes === 0 || invalidRows > 0}
          isLoading={isSaving}
          onClick={onSave}
        />
      </HStack>
      {invalidRows > 0 && (
        <HStack hAlign="end">
          <RuleNotice kind="hard" message={`Fix ${plural(invalidRows, 'row')} before saving`} />
        </HStack>
      )}
      {saveError && (
        <HStack hAlign="end">
          <RuleNotice kind="hard" message={saveError} />
        </HStack>
      )}
    </VStack>
  )
}
