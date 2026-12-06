import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Drawer, DrawerHeader } from '@astryxdesign/core/Drawer'
import { Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

export interface SidePanelAction {
  label: string
  /** Runs on the button and on Enter inside the panel. */
  onSubmit: () => void
  isLoading?: boolean
  isDisabled?: boolean
}

/**
 * Create/edit panel for single rows: Astryx Drawer, right side, 480px.
 * The title says what you're doing ("New passenger", "Edit cabin 742").
 * One column of fields; footer pinned with the primary action on the right and
 * Cancel next to it. Esc or Cancel closes it; with unsaved changes an inline
 * "Discard changes?" row replaces the footer buttons (never a browser dialog).
 * Enter submits.
 * Usage:
 *   <SidePanel isOpen={open} onClose={() => setOpen(false)} title="New passenger"
 *     isDirty={dirty} primary={{ label: 'Create passenger', onSubmit: save, isLoading }}>
 *     <TextInput label="First name" … />
 *   </SidePanel>
 */
export function SidePanel({
  isOpen,
  onClose,
  title,
  subtitle,
  isDirty = false,
  primary,
  children,
}: {
  isOpen: boolean
  onClose: () => void
  title: ReactNode
  subtitle?: ReactNode
  isDirty?: boolean
  primary?: SidePanelAction
  children: ReactNode
}) {
  const [isConfirming, setIsConfirming] = useState(false)

  const requestClose = () => {
    if (isDirty && !isConfirming) {
      setIsConfirming(true)
      return
    }
    setIsConfirming(false)
    onClose()
  }

  const discard = () => {
    setIsConfirming(false)
    onClose()
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (primary && !primary.isDisabled && !primary.isLoading) primary.onSubmit()
  }

  const label = typeof title === 'string' ? title : 'Side panel'

  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={(open) => (open ? undefined : requestClose())}
      label={label}
      width={480}
      purpose="form"
      padding={5}
    >
      <VStack as="form" onSubmit={submit} height="100%">
        <Layout
          header={<DrawerHeader title={title} subtitle={subtitle} onOpenChange={() => requestClose()} />}
          content={
            <LayoutContent>
              <VStack gap={4}>{children}</VStack>
            </LayoutContent>
          }
          footer={
            <LayoutFooter hasDivider>
              {isConfirming ? (
                <HStack gap={2} hAlign="end" vAlign="center" role="alert">
                  <Text>Discard changes?</Text>
                  <Button label="Keep editing" onClick={() => setIsConfirming(false)} />
                  <Button label="Discard" variant="destructive" onClick={discard} data-autofocus />
                </HStack>
              ) : (
                <HStack gap={2} hAlign="end" vAlign="center">
                  <Button label="Cancel" onClick={requestClose} />
                  {primary && (
                    <Button
                      type="submit"
                      label={primary.label}
                      variant="primary"
                      isLoading={primary.isLoading}
                      isDisabled={primary.isDisabled}
                    />
                  )}
                </HStack>
              )}
            </LayoutFooter>
          }
        />
      </VStack>
    </Drawer>
  )
}
