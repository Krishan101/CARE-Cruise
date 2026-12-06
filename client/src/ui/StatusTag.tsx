import { HStack } from '@astryxdesign/core/Stack'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Text } from '@astryxdesign/core/Text'

export type StatusTone = 'success' | 'warning' | 'error' | 'info' | 'gray'

const DOT: Record<StatusTone, 'success' | 'warning' | 'error' | 'accent' | 'neutral'> = {
  success: 'success',
  warning: 'warning',
  error: 'error',
  info: 'accent',
  gray: 'neutral',
}

const TEXT_CLASS: Record<StatusTone, string> = {
  success: 'text-success',
  warning: 'text-warning',
  error: 'text-error',
  info: 'text-info',
  gray: 'text-secondary',
}

/**
 * A status word. Colour carries meaning only in text or a dot beside the word,
 * never as a fill (DESIGN.md §Colour).
 * - `variant="dot"` (default): StatusDot + primary label — trips, accounts.
 * - `variant="text"`: the label itself in the status colour — balances.
 * Usage: `<StatusTag tone="success" label="Active" />`,
 *        `<StatusTag variant="text" tone="warning" label="Owing $1,579.00" />`
 */
export function StatusTag({
  tone,
  label,
  variant = 'dot',
}: {
  tone: StatusTone
  label: string
  variant?: 'dot' | 'text'
}) {
  if (variant === 'text') {
    return (
      <HStack as="span" className={`inline-flex ${TEXT_CLASS[tone]}`}>
        <Text color="inherit" hasTabularNumbers>
          {label}
        </Text>
      </HStack>
    )
  }
  return (
    <HStack as="span" gap={1.5} vAlign="center" className="inline-flex">
      <StatusDot variant={DOT[tone]} label={label} />
      <Text color="primary">{label}</Text>
    </HStack>
  )
}
