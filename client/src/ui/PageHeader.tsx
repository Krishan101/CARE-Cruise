import type { ReactNode } from 'react'
import { BreadcrumbItem, Breadcrumbs } from '@astryxdesign/core/Breadcrumbs'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

export interface PageFact {
  label: string
  value: ReactNode
}

/**
 * Page title (left), key facts as label/value pairs (never a "·"-joined
 * string), actions on the right with at most one primary button.
 * Usage:
 *   <PageHeader
 *     breadcrumbs={[{ label: 'Groups', href: '/trips/7/groups' }, { label: 'Patel family' }]}
 *     title="Patel family"
 *     facts={[{ label: 'Lead', value: 'Priya Patel' }, { label: 'Members', value: 5 }]}
 *     actions={<Button label="Record payment" variant="primary" />}
 *   />
 */
export function PageHeader({
  title,
  breadcrumbs,
  facts,
  actions,
}: {
  title: string
  breadcrumbs?: { label: string; href?: string }[]
  facts?: PageFact[]
  actions?: ReactNode
}) {
  return (
    <VStack gap={2}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <Breadcrumbs variant="supporting">
          {breadcrumbs.map((b, i) => (
            <BreadcrumbItem key={i} href={b.href}>
              {b.label}
            </BreadcrumbItem>
          ))}
        </Breadcrumbs>
      )}
      <HStack gap={4} hAlign="between" vAlign="center" wrap="wrap">
        <Heading level={2} accessibilityLevel={1}>
          {title}
        </Heading>
        {actions && (
          <HStack gap={2} vAlign="center">
            {actions}
          </HStack>
        )}
      </HStack>
      {facts && facts.length > 0 && (
        <HStack gap={6} wrap="wrap" vAlign="center">
          {facts.map((f) => (
            <HStack key={f.label} gap={2} vAlign="center">
              <Text type="label" color="secondary">
                {f.label}
              </Text>
              {typeof f.value === 'string' || typeof f.value === 'number' ? (
                <Text color="primary" hasTabularNumbers>
                  {f.value}
                </Text>
              ) : (
                f.value
              )}
            </HStack>
          ))}
        </HStack>
      )}
    </VStack>
  )
}
