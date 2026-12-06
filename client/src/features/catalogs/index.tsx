import { Tab, TabList } from '@astryxdesign/core/TabList'
import { StaffPlaceholder } from '../../app/Placeholder.tsx'

const TABS = [
  { value: 'ports', label: 'Ports' },
  { value: 'stateroom-types', label: 'Stateroom types' },
  { value: 'entertainment', label: 'Entertainment' },
  { value: 'packages', label: 'Packages' },
] as const

type CatalogTab = (typeof TABS)[number]['value']

const WHAT: Record<CatalogTab, string> = {
  ports: 'A table of ports with an edit panel.',
  'stateroom-types': 'A table of stateroom types with an edit panel (beds count guests aged 5 and over).',
  entertainment: 'A table of entertainment types with an edit panel (fee, minimum age).',
  packages: 'A table of packages with an edit panel (category, unit, price, minimum age).',
}

/** `/catalogs/:tab` (ADMIN). Tabs are real routes. Placeholder until S3. */
export function CatalogPage({ tab }: { tab: CatalogTab }) {
  return (
    <StaffPlaceholder
      title="Catalogs"
      slice="S3"
      what={WHAT[tab]}
      tabs={
        <TabList value={tab} onChange={() => {}} hasDivider>
          {TABS.map((t) => (
            <Tab key={t.value} value={t.value} label={t.label} href={`/catalogs/${t.value}`} />
          ))}
        </TabList>
      }
    />
  )
}
