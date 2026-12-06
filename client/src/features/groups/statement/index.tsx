import type { GroupSectionProps } from '../../../app/workspace.ts'
import { EmptyState } from '../../../ui/index.ts'

/** Group workspace section "Statement lines" (#statement). Placeholder until S12. */
export function StatementSection(_props: GroupSectionProps) {
  return <EmptyState title="Statement lines arrive with S12" description="Line items from the group statement, payments and the balance." />
}
