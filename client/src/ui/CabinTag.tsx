import { HStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

/**
 * The staff console signature: a cabin number in tabular mono inside a
 * hairline-bordered tag. Use it wherever a cabin number appears (tables,
 * occupancy, Ctrl+K results, panel titles) and for nothing else.
 * Usage: `<CabinTag number="742" />`
 */
export function CabinTag({ number }: { number: string | number }) {
  return (
    <HStack
      as="span"
      vAlign="center"
      paddingInline={1}
      className="inline-flex align-baseline rounded-sm border border-border bg-surface"
    >
      <Text type="code" hasTabularNumbers color="primary">
        {String(number)}
      </Text>
    </HStack>
  )
}
