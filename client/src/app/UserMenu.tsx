import { DropdownMenu } from '@astryxdesign/core/DropdownMenu'
import { Icon } from '@astryxdesign/core/Icon'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { ChevronsUpDown, KeyRound, LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { ROLE_LABEL, useLogout } from '../lib/auth.ts'
import { useSessionUser } from './session.ts'
import { lucide } from './nav.ts'

const KeyIcon = lucide(KeyRound)
const SignOutIcon = lucide(LogOut)

/** Sidebar footer: who is signed in and at which level, with Change password and Sign out. */
export function UserMenu() {
  const me = useSessionUser()
  const logout = useLogout()
  const navigate = useNavigate()

  return (
    <DropdownMenu
      placement="above"
      menuWidth={216}
      items={[
        { label: 'Change password', icon: KeyIcon, href: '/change-password' },
        {
          label: 'Sign out',
          icon: SignOutIcon,
          onClick: () => logout.mutate(undefined, { onSettled: () => navigate('/login', { replace: true }) }),
        },
      ]}
      renderTrigger={(props) => (
        <HStack
          as="button"
          {...props}
          gap={2}
          padding={2}
          vAlign="center"
          aria-label={`${me.displayName}, ${ROLE_LABEL[me.role]}. Account menu`}
          className="w-full cursor-pointer rounded-md text-start transition-colors duration-120 motion-reduce:transition-none hover:bg-overlay-hover focus-visible:outline-2 focus-visible:outline-accent-bg"
        >
          <VStack gap={0.5} className="min-w-0 flex-1">
            <Text type="label" color="primary" maxLines={1}>
              {me.displayName}
            </Text>
            <Text type="supporting" color="secondary" maxLines={1}>
              {ROLE_LABEL[me.role]}
            </Text>
          </VStack>
          <Icon icon={ChevronsUpDown} size="sm" color="secondary" />
        </HStack>
      )}
    />
  )
}
