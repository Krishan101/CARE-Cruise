import type { GroupSectionProps } from '../../../app/workspace.ts'
import { EmptyState } from '../../../ui/index.ts'

/** Group workspace section "Entertainment reservations" (#entertainment). Placeholder until S11. */
export function EntertainmentSection(_props: GroupSectionProps) {
  return <EmptyState title="Entertainment reservations arrive with S11" description="Reservations with date, guests and fee, and New reservation." />
}
