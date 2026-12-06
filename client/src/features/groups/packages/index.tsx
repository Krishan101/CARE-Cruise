import type { GroupSectionProps } from '../../../app/workspace.ts'
import { EmptyState } from '../../../ui/index.ts'

/** Group workspace section "Packages" (#packages). Placeholder until S10. */
export function PackagesSection(_props: GroupSectionProps) {
  return <EmptyState title="Packages arrive with S10" description="A members by packages grid; ticking a box sells the package for the whole trip." />
}
