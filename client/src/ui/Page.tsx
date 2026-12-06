import type { ReactNode } from 'react'
import { VStack } from '@astryxdesign/core/Stack'

/**
 * Console page frame: 24px padding, 32px between page sections, content up to
 * 1440px wide (gutters grow beyond that). Every staff page renders inside one.
 * Usage: `<Page><PageHeader title="Passengers" /><DataTable … /></Page>`
 */
export function Page({ children }: { children: ReactNode }) {
  return (
    <VStack padding={6} gap={8} maxWidth={1440} className="mx-auto w-full">
      {children}
    </VStack>
  )
}
