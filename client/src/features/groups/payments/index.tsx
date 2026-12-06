import type { GroupSectionProps } from '../../../app/workspace.ts'
import { EmptyState } from '../../../ui/index.ts'

/** Group workspace section "Payments" (#payments). Placeholder until S12. */
export function PaymentsSection(_props: GroupSectionProps) {
  return <EmptyState title="Payments arrive with S12" description="Payments with date, method and amount, and Record payment." />
}
