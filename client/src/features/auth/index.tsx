import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import type { Me } from '@care/shared/api'
import { BarePage } from '../../app/StatusPages.tsx'
import { homePath, useLogin, useLogout, useMe } from '../../lib/auth.ts'
import { toInlineError } from '../../lib/errors.ts'
import { RuleNotice } from '../../ui/index.ts'

/** Where to go after sign-in: the page you were sent away from, if your role can use it. */
function afterLogin(me: Me, from: string | undefined): string {
  if (me.mustChangePassword) return '/change-password'
  const home = homePath(me)
  if (!from || from === '/login') return home
  const isPortalPath = from.startsWith('/portal')
  return isPortalPath === (me.role === 'PASSENGER') ? from : home
}

/**
 * `/login` — one sign-in for staff (username) and passengers (email).
 * Minimal working version from F6; S1 extends it.
 */
export function LoginPage() {
  const { data: me } = useMe()
  const login = useLogin()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [missing, setMissing] = useState(false)

  if (me && !login.isPending) return <Navigate to={afterLogin(me, from)} replace />

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!username.trim() || !password) {
      setMissing(true)
      return
    }
    setMissing(false)
    login.mutate({ username: username.trim(), password }, { onSuccess: (m) => navigate(afterLogin(m, from), { replace: true }) })
  }

  const error = toInlineError(login.error)

  return (
    <BarePage>
      <VStack gap={2}>
        <Text type="label" color="secondary">
          CARE
        </Text>
        <Heading level={1}>Sign in</Heading>
      </VStack>
      <VStack as="form" gap={4} onSubmit={submit}>
        <TextInput
          label="Username or email"
          description="Staff use their username. Passengers use their email address."
          value={username}
          onChange={setUsername}
          autoComplete="username"
          hasAutoFocus
          status={missing && !username.trim() ? { type: 'error', message: 'Enter your username or email.' } : undefined}
        />
        <TextInput
          type="password"
          label="Password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          status={missing && !password ? { type: 'error', message: 'Enter your password.' } : undefined}
        />
        {error && <RuleNotice kind="hard" message={error.message} />}
        <Button type="submit" label="Sign in" variant="primary" isLoading={login.isPending} />
      </VStack>
    </BarePage>
  )
}

/** `/change-password` — forced first-login reset and voluntary change. Placeholder until S1. */
export function ChangePasswordPage() {
  const logout = useLogout()
  const navigate = useNavigate()
  return (
    <BarePage>
      <Heading level={1}>Change password</Heading>
      <Text color="secondary">The change password form arrives with S1.</Text>
      <Button
        label="Sign out"
        isLoading={logout.isPending}
        onClick={() => logout.mutate(undefined, { onSettled: () => navigate('/login', { replace: true }) })}
      />
    </BarePage>
  )
}
