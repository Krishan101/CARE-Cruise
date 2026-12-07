import { Tab, TabList } from '@astryxdesign/core/TabList'
import { CatalogTab } from './CatalogTab.tsx'
import { ENTERTAINMENT, PACKAGES, PORTS, STATEROOM_TYPES } from './defs.tsx'

const TABS = [
  { value: 'ports', label: 'Ports' },
  { value: 'stateroom-types', label: 'Stateroom types' },
  { value: 'entertainment', label: 'Entertainment' },
  { value: 'packages', label: 'Packages' },
] as const

type CatalogTabName = (typeof TABS)[number]['value']

/** `/catalogs/:tab` (ADMIN). Tabs are real routes; each tab lists one catalog with a create/edit panel. */
export function CatalogPage({ tab }: { tab: CatalogTabName }) {
  const tabs = (
    <TabList value={tab} onChange={() => {}} hasDivider>
      {TABS.map((t) => (
        <Tab key={t.value} value={t.value} label={t.label} href={`/catalogs/${t.value}`} />
      ))}
    </TabList>
  )
  switch (tab) {
    case 'ports':
      return <CatalogTab key={tab} def={PORTS} tabs={tabs} />
    case 'stateroom-types':
      return <CatalogTab key={tab} def={STATEROOM_TYPES} tabs={tabs} />
    case 'entertainment':
      return <CatalogTab key={tab} def={ENTERTAINMENT} tabs={tabs} />
    case 'packages':
      return <CatalogTab key={tab} def={PACKAGES} tabs={tabs} />
  }
}
