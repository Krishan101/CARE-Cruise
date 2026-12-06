import { useMemo } from 'react'
import { CommandPalette } from '@astryxdesign/core/CommandPalette'
import { Icon } from '@astryxdesign/core/Icon'
import { HStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { createStaticSource } from '@astryxdesign/core/Typeahead'
import type { SearchableItem } from '@astryxdesign/core/Typeahead'
import { useNavigate } from 'react-router-dom'
import type { NavEntry } from './nav.ts'

type Command = SearchableItem<{ entry: NavEntry; path: string }>

/**
 * Ctrl+K command bar shell: navigation commands for the role's entries only.
 * Search results (passengers, groups, trips, cabins) arrive with S14.
 */
export function CommandBar({
  isOpen,
  onOpenChange,
  entries,
  tripId,
}: {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  entries: NavEntry[]
  tripId: number | null
}) {
  const navigate = useNavigate()

  const source = useMemo(() => {
    const items: Command[] = entries.map((entry) => ({
      id: entry.id,
      label: entry.label,
      auxiliaryData: { entry, path: entry.to(tripId) },
    }))
    return createStaticSource(items, { keywords: (i) => [i.auxiliaryData?.entry.label ?? '', i.auxiliaryData?.entry.section ?? ''] })
  }, [entries, tripId])

  return (
    <CommandPalette<Command>
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      label="Command bar"
      searchSource={source}
      emptyBootstrapText="Type to find a page"
      emptySearchText="No page matches. Searching passengers, groups and cabins arrives with S14."
      onValueChange={(id) => {
        const cmd = entries.find((e) => e.id === id)
        if (!cmd) return
        onOpenChange(false)
        navigate(cmd.to(tripId))
      }}
      renderItem={(item) => (
        <HStack gap={2} vAlign="center" hAlign="between" width="100%">
          <HStack gap={2} vAlign="center">
            {item.auxiliaryData && <Icon icon={item.auxiliaryData.entry.icon} size="sm" color="secondary" />}
            <Text>{item.label}</Text>
          </HStack>
          <Text type="supporting" color="secondary">
            {item.auxiliaryData?.entry.section ?? ''}
          </Text>
        </HStack>
      )}
    />
  )
}
