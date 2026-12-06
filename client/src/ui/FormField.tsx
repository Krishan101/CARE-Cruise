import type { ReactNode } from 'react'
import { Field } from '@astryxdesign/core/Field'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { fieldStatus, optionalLabel } from './fieldHelpers.ts'

/**
 * Label above the control; "(optional)" in the label for optional fields (no
 * asterisks); help text below in the supporting style. A server `field` error
 * replaces the help text in error colour.
 * Wraps any control that does not draw its own label. Give the control `id={inputID}`.
 * Usage:
 *   <FormField label="Phone" inputID="phone" isOptional help="Include the country code"
 *     error={fieldError(mutation.error, 'phone')}>
 *     <NumberInput id="phone" … />
 *   </FormField>
 * For Astryx inputs that draw their own label (TextInput, Selector…), pass
 * `label={optionalLabel('Phone', true)}` and `status={fieldStatus(error)}` instead.
 */
export function FormField({
  label,
  inputID,
  isOptional,
  help,
  error,
  children,
}: {
  label: string
  inputID: string
  isOptional?: boolean
  help?: string
  error?: string
  children: ReactNode
}) {
  return (
    <VStack gap={1}>
      <Field label={optionalLabel(label, isOptional)} inputID={inputID} status={fieldStatus(error)}>
        {children}
      </Field>
      {help && !error && (
        <Text type="supporting" color="secondary">
          {help}
        </Text>
      )}
    </VStack>
  )
}
