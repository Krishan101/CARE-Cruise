import type { ReactNode } from 'react'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { EmptyState, Page, PageHeader } from '../ui/index.ts'

/**
 * Stand-in for a staff page until its slice lands: the real title and a plain
 * line saying what will be built. Slices replace the page, not this helper.
 */
export function StaffPlaceholder({
  title,
  feature,
  slice,
  what,
  breadcrumbs,
  tabs,
}: {
  title: string
  /** What arrives, when it isn't the page title (e.g. "The ship page"). */
  feature?: string
  slice: string
  what: string
  breadcrumbs?: { label: string; href?: string }[]
  tabs?: ReactNode
}) {
  return (
    <Page>
      <VStack gap={4}>
        <PageHeader title={title} breadcrumbs={breadcrumbs} />
        {tabs}
      </VStack>
      <EmptyState title={`${feature ?? title} arrives with ${slice}`} description={what} />
    </Page>
  )
}

/** Portal stand-in: serif page title (level 1) and what will be shown. */
export function PortalPlaceholder({ title, what }: { title: string; what: string }) {
  return (
    <VStack gap={6}>
      <Heading level={1}>{title}</Heading>
      <EmptyState title={`${title} arrives with S13`} description={what} />
    </VStack>
  )
}
