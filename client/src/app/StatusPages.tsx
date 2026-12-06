import type { ReactNode } from 'react'
import { Center } from '@astryxdesign/core/Center'
import { Heading } from '@astryxdesign/core/Heading'
import { Link } from '@astryxdesign/core/Link'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Theme } from '@astryxdesign/core/theme'
import { useMe } from '../lib/auth.ts'
import { toInlineError } from '../lib/errors.ts'
import { carePortalTheme } from '../ui/theme/index.ts'

/**
 * Frame for pages outside the staff and portal shells (login, change password,
 * 403, 404): a centred column on the body background. Passengers see it in the
 * portal theme.
 */
export function BarePage({ children }: { children: ReactNode }) {
  const { data: me } = useMe()
  const frame = (
    <Center axis="both" padding={6} className="min-h-dvh bg-body text-primary">
      <VStack as="main" gap={6} width="100%" maxWidth={400}>
        {children}
      </VStack>
    </Center>
  )
  return me?.role === 'PASSENGER' ? (
    <Theme theme={carePortalTheme} mode="light">
      {frame}
    </Theme>
  ) : (
    frame
  )
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <BarePage>
      <VStack gap={3}>
        <Heading level={1}>{title}</Heading>
        <Text color="secondary">{body}</Text>
        <Link href="/" isStandalone>
          Go to your home page
        </Link>
      </VStack>
    </BarePage>
  )
}

export function NotFoundPage() {
  return <Message title="Page not found" body="There is nothing at this address. Check the link, or start again from your home page." />
}

export function ForbiddenPage() {
  return <Message title="Not available for your account" body="Your account level does not include this page. Ask an administrator if you need it." />
}

/** Shown when the session check itself fails (server down, network). */
export function ErrorPage({ error }: { error: unknown }) {
  return <Message title="CARE could not load" body={toInlineError(error)?.message ?? 'Try again in a moment.'} />
}
