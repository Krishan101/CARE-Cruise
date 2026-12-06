import { useEffect, useRef, useState } from 'react'
import type { ComponentType, MouseEvent, ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@astryxdesign/core/Button'
import { Divider } from '@astryxdesign/core/Divider'
import { Heading } from '@astryxdesign/core/Heading'
import { Link } from '@astryxdesign/core/Link'
import { HStack, StackItem, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { GroupWorkspace } from '@care/shared/api'
import { useLocation, useParams } from 'react-router-dom'
import { CabinsSection } from '../features/groups/cabins/index.tsx'
import { EntertainmentSection } from '../features/groups/entertainment/index.tsx'
import { MembersSection } from '../features/groups/members/index.tsx'
import { OccupancySection } from '../features/groups/occupancy/index.tsx'
import { PackagesSection } from '../features/groups/packages/index.tsx'
import { PaymentsSection } from '../features/groups/payments/index.tsx'
import { StatementSection } from '../features/groups/statement/index.tsx'
import { api, isNotImplemented } from '../lib/api.ts'
import { toInlineError } from '../lib/errors.ts'
import { BalanceTag, EMPTY_VALUE, PageHeader, RuleNotice } from '../ui/index.ts'
import type { PageFact } from '../ui/index.ts'
import type { GroupSectionProps } from './workspace.ts'

export interface WorkspaceSection {
  /** Hash id, e.g. `members` → `#members`. */
  id: string
  label: string
  count?: number
  content: ReactNode
}

/** How far below the column's top edge a section counts as reached. */
const SPY_OFFSET = 48

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Group workspace frame (DESIGN.md W1): header with the balance stays in view;
 * a 168px section index on the left shows counts, highlights the section in
 * view, and deep-links with the hash (`#packages`); sections scroll as one column.
 */
export function WorkspaceFrame({
  title,
  breadcrumbs,
  facts,
  actions,
  notice,
  sections,
}: {
  title: string
  breadcrumbs: { label: string; href?: string }[]
  facts: PageFact[]
  actions?: ReactNode
  notice?: ReactNode
  sections: WorkspaceSection[]
}) {
  const { hash } = useLocation()
  const [initialHash] = useState(hash)
  const sectionIds = sections.map((s) => s.id).join(',')
  const scrollRef = useRef<HTMLElement | null>(null)
  const [active, setActive] = useState(initialHash.slice(1) || sections[0]?.id)

  // After a jump (deep link or index click), the jump's own scrolling must not
  // move the highlight; the user's next scroll does.
  const lockUntil = useRef(0)

  // Deep link: jump to the hash section on arrival.
  useEffect(() => {
    const id = initialHash.slice(1)
    if (!id) return
    lockUntil.current = Date.now() + 800
    document.getElementById(id)?.scrollIntoView({ block: 'start' })
  }, [initialHash])

  // Scroll-spy: the last section whose top has reached the top of the column is current.
  useEffect(() => {
    const root = scrollRef.current
    if (!root) return
    const onScroll = () => {
      if (Date.now() < lockUntil.current) return
      const top = root.getBoundingClientRect().top + SPY_OFFSET
      let current: string | undefined
      for (const id of sectionIds.split(',')) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= top) current = id
      }
      setActive(current ?? sectionIds.split(',')[0])
    }
    root.addEventListener('scroll', onScroll, { passive: true })
    return () => root.removeEventListener('scroll', onScroll)
  }, [sectionIds])

  const jump = (e: MouseEvent, id: string) => {
    e.preventDefault()
    lockUntil.current = Date.now() + 800
    document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    history.replaceState(history.state, '', '#' + id)
    setActive(id)
  }

  return (
    <VStack maxWidth={1440} className="mx-auto h-full w-full">
      <VStack gap={4} paddingInline={6} paddingBlockStart={6} paddingBlockEnd={4}>
        <PageHeader title={title} breadcrumbs={breadcrumbs} facts={facts} actions={actions} />
        {notice}
      </VStack>
      <Divider />
      <StackItem size="fill">
        <HStack height="100%">
          <StackItem size="static">
            <VStack as="nav" aria-label="Sections" width={168} gap={0.5} paddingBlock={6} paddingInlineStart={6} paddingInlineEnd={2}>
              {sections.map((s) => (
                <HStack key={s.id} gap={2} vAlign="center" hAlign="between" paddingBlock={1.5} paddingInline={2}>
                  <Link href={`#${s.id}`} onClick={(e) => jump(e, s.id)} color={active === s.id ? 'accent' : 'primary'} weight={active === s.id ? 'medium' : 'normal'}>
                    {s.label}
                  </Link>
                  {s.count != null && (
                    <Text type="supporting" color="secondary" hasTabularNumbers>
                      {s.count}
                    </Text>
                  )}
                </HStack>
              ))}
            </VStack>
          </StackItem>
          <StackItem size="fill" isScrollable ref={scrollRef}>
            <VStack gap={8} padding={6}>
              {sections.map((s) => (
                <VStack key={s.id} as="section" id={s.id} aria-labelledby={`${s.id}-title`} gap={3}>
                  <Heading level={4} accessibilityLevel={2} id={`${s.id}-title`}>
                    {s.label}
                  </Heading>
                  {s.content}
                </VStack>
              ))}
            </VStack>
          </StackItem>
        </HStack>
      </StackItem>
    </VStack>
  )
}

const SECTIONS: { id: string; label: string; Component: ComponentType<GroupSectionProps>; count?: (w: GroupWorkspace) => number }[] = [
  { id: 'members', label: 'Members', Component: MembersSection, count: (w) => w.members.length },
  { id: 'cabins', label: 'Cabins', Component: CabinsSection, count: (w) => w.cabins.length },
  { id: 'occupancy', label: 'Occupancy', Component: OccupancySection },
  { id: 'packages', label: 'Packages', Component: PackagesSection },
  { id: 'entertainment', label: 'Entertainment', Component: EntertainmentSection, count: (w) => w.reservations.length },
  { id: 'payments', label: 'Payments', Component: PaymentsSection, count: (w) => w.payments.length },
  { id: 'statement', label: 'Statement', Component: StatementSection },
]

/** `/trips/:tripId/groups/:groupId` — the group workspace, sections from features/groups/<section>. */
export function GroupWorkspacePage() {
  const params = useParams()
  const tripId = Number(params.tripId)
  const groupId = Number(params.groupId)
  const query = useQuery({
    queryKey: ['groups', groupId],
    queryFn: () => api<GroupWorkspace>('GET', `/api/groups/${groupId}`),
  })
  const w = query.data
  const name = w?.group.groupName ?? `Group ${groupId}`

  const notice = query.error ? (
    <RuleNotice
      kind="page"
      status={isNotImplemented(query.error) ? 'info' : 'error'}
      title={isNotImplemented(query.error) ? 'Group details arrive with S8' : (toInlineError(query.error)?.message ?? '')}
    />
  ) : undefined

  return (
    <WorkspaceFrame
      title={name}
      breadcrumbs={[{ label: 'Groups', href: `/trips/${tripId}/groups` }, { label: name }]}
      facts={[
        { label: 'Lead', value: w?.group.lead?.fullName ?? EMPTY_VALUE },
        { label: 'Members', value: w ? w.group.memberCount : EMPTY_VALUE },
        { label: 'Cabins', value: w ? w.group.cabinCount : EMPTY_VALUE },
        { label: 'Balance', value: w ? <BalanceTag balance={w.balance} /> : EMPTY_VALUE },
      ]}
      actions={<Button label="Record payment" variant="primary" href="#payments" />}
      notice={notice}
      sections={SECTIONS.map(({ id, label, Component, count }) => ({
        id,
        label,
        count: w && count ? count(w) : undefined,
        content: <Component tripId={tripId} groupId={groupId} workspace={w} />,
      }))}
    />
  )
}
