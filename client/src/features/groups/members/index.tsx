import type { GroupSectionProps } from '../../../app/workspace.ts'
import { EmptyState } from '../../../ui/index.ts'

/** Group workspace section "Members" (#members). Placeholder until S8. */
export function MembersSection(_props: GroupSectionProps) {
  return <EmptyState title="Members arrive with S8" description="Group members with age, contact details and cabin, Add member and Make lead." />
}
