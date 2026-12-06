import type { ReactNode } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Icon } from '@astryxdesign/core/Icon'
import { HStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

type Props =
  /** Hard rule: the action is disabled; the reason sits directly under it in error text. */
  | { kind: 'hard'; message: string }
  /** Soft rule: the action stays enabled; a warning line sits under it. */
  | { kind: 'soft'; message: string }
  /** Page-level state (locked ship, waiting on B1): one Banner under the PageHeader. */
  | { kind: 'page'; status?: 'info' | 'warning' | 'error'; title: string; description?: string; action?: ReactNode }

/**
 * Rule feedback (STACK rule codes R1–R10), DESIGN.md §RuleNotice.
 * Usage:
 *   `<RuleNotice kind="hard" message="Ana Ruiz is already in Patel family on this trip" />`
 *   `<RuleNotice kind="soft" message="4 groups are booked on this trip. …" />`
 *   `<RuleNotice kind="page" status="info" title="Structure locked: …" />`
 * A server `RULE_VIOLATION` uses the same component with `message={error.message}`.
 */
export function RuleNotice(props: Props) {
  if (props.kind === 'page') {
    return (
      <Banner
        status={props.status ?? 'info'}
        title={props.title}
        description={props.description}
        endContent={props.action}
      />
    )
  }
  const hard = props.kind === 'hard'
  return (
    <HStack gap={1.5} vAlign="start" className={hard ? 'text-error' : 'text-warning'} role={hard ? 'alert' : undefined}>
      <Icon icon={hard ? 'error' : 'warning'} size="sm" color={hard ? 'error' : 'warning'} />
      <Text type="supporting" color="inherit">
        {props.message}
      </Text>
    </HStack>
  )
}
