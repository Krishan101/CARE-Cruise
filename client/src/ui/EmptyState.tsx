import type { ReactNode } from 'react'
import { EmptyState as AstryxEmptyState } from '@astryxdesign/core/EmptyState'

/**
 * One sentence saying what's missing, plus the create action. No illustration.
 * Usage: `<EmptyState title="No groups on this trip yet" action={<Button label="New group" variant="primary" />} />`
 */
export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <AstryxEmptyState title={title} description={description} actions={action} isCompact />
}
