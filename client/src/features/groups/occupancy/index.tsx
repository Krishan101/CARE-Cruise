import type { GroupSectionProps } from '../../../app/workspace.ts'
import { EmptyState } from '../../../ui/index.ts'

/** Group workspace section "Occupancy" (#occupancy). Placeholder until S9. */
export function OccupancySection(_props: GroupSectionProps) {
  return <EmptyState title="Occupancy arrives with S9" description="One cabin choice per member, limited by each cabin's beds." />
}
