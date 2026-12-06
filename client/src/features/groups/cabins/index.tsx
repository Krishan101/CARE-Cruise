import type { GroupSectionProps } from '../../../app/workspace.ts'
import { EmptyState } from '../../../ui/index.ts'

/** Group workspace section "Cabins" (#cabins). Placeholder until S9. */
export function CabinsSection(_props: GroupSectionProps) {
  return <EmptyState title="Cabins arrive with S9" description="The group's booked cabins with type, beds and price, and Book cabin." />
}
