import type { GroupWorkspace } from '@care/shared/api'

/**
 * Props every group-workspace section receives (features/groups/<section>).
 * `workspace` is `GET /api/groups/:groupId`; undefined while loading or until S8.
 */
export interface GroupSectionProps {
  tripId: number
  groupId: number
  workspace: GroupWorkspace | undefined
}
