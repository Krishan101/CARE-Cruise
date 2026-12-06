import { Text } from '@astryxdesign/core/Text'
import { formatMoney } from '@care/shared/rules'
import { EMPTY_VALUE } from './formatDateTime.ts'

/**
 * USD amount, 2 decimals, tabular figures; negatives use a minus sign (−$50.00).
 * Empty value renders an em dash.
 * Usage: `<Money value={1240} />` → $1,240.00
 */
export function Money({ value, color }: { value: number | null | undefined; color?: 'primary' | 'secondary' }) {
  return (
    <Text hasTabularNumbers color={color ?? 'inherit'}>
      {value == null ? EMPTY_VALUE : formatMoney(value)}
    </Text>
  )
}
