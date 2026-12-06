import { useState } from 'react'
import type { ReactNode } from 'react'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Table, useTablePagination } from '@astryxdesign/core/Table'
import type { ColumnWidth, TableColumn } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { plural } from '@care/shared/rules'
import { EmptyState } from './EmptyState.tsx'
import { EMPTY_VALUE } from './formatDateTime.ts'

/** Class the `/` shortcut looks for (app/useShortcuts). One page search per page. */
export const PAGE_SEARCH_CLASS = 'care-page-search'

export interface DataColumn<T> {
  key: string
  /** Sentence case. */
  header: string
  /** Money, counts, nights: right-aligned, tabular figures. */
  numeric?: boolean
  width?: ColumnWidth
  /** Cell content; defaults to `row[key]`, or `None` when empty. */
  render?: (row: T) => ReactNode
}

const PAGE_SIZE = 100
const PAGINATE_ABOVE = 200

/**
 * Compact table for every console list (Astryx Table): sticky header (theme),
 * hairline rows, no zebra, numeric columns right-aligned and tabular.
 * Filter bar above: a search input (focus with `/`), up to three filters, and
 * the result count at the right. Paginates at 100 per page above 200 rows.
 * Open a record from a Link or Button in the row's main cell.
 * Usage:
 *   <DataTable rows={groups} idKey="groupId" noun="group"
 *     columns={[{ key: 'name', header: 'Group', render: (g) => <Link href={…}>{g.name}</Link> },
 *               { key: 'members', header: 'Members', numeric: true }]}
 *     search={{ value: q, onChange: setQ, label: 'Search groups' }}
 *     empty={<EmptyState title="No groups on this trip yet" action={…} />} />
 */
export function DataTable<T extends Record<string, unknown>>({
  rows,
  columns,
  idKey,
  noun,
  search,
  filters,
  empty,
}: {
  rows: T[]
  columns: DataColumn<T>[]
  idKey: keyof T & string
  /** Singular noun for the result count: "12 groups". */
  noun: string
  search?: { value: string; onChange: (v: string) => void; label: string; placeholder?: string }
  /** Up to three filter controls (Selector, size sm). */
  filters?: ReactNode
  empty?: ReactNode
}) {
  const [page, setPage] = useState(1)
  const paginate = rows.length > PAGINATE_ABOVE
  const pagination = useTablePagination<T>({
    page,
    onPageChange: setPage,
    totalItems: rows.length,
    pageSize: PAGE_SIZE,
    position: paginate ? 'below' : 'none',
  })
  const pageRows = paginate ? rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) : rows

  const tableColumns: TableColumn<T>[] = columns.map((c) => ({
    key: c.key,
    header: c.header,
    width: c.width,
    align: c.numeric ? 'end' : 'start',
    renderCell: (row: T) => {
      const content = c.render ? c.render(row) : cellText(row[c.key])
      return c.numeric ? <Text hasTabularNumbers>{content}</Text> : content
    },
  }))

  return (
    <VStack gap={3}>
      {(search || filters) && (
        <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
          <HStack gap={2} vAlign="center" wrap="wrap">
            {search && (
              <TextInput
                type="search"
                size="sm"
                label={search.label}
                isLabelHidden
                placeholder={search.placeholder ?? 'Search'}
                startIcon="search"
                value={search.value}
                onChange={(v) => {
                  setPage(1)
                  search.onChange(v)
                }}
                hasClear
                containerClassName={PAGE_SEARCH_CLASS}
              />
            )}
            {filters}
          </HStack>
          <Text type="supporting" color="secondary" hasTabularNumbers>
            {plural(rows.length, noun)}
          </Text>
        </HStack>
      )}
      <Table<T>
        data={pageRows}
        columns={tableColumns}
        idKey={idKey}
        density="compact"
        dividers="rows"
        hasHover
        plugins={paginate ? { pagination } : undefined}
        emptyState={empty ?? <EmptyState title={`No ${plural(2, noun).replace(/^2 /, '')} yet`} />}
      />
    </VStack>
  )
}

function cellText(v: unknown): ReactNode {
  if (v == null || v === '') return EMPTY_VALUE
  return String(v)
}
