import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import type { ChangePasswordBody, Me } from '@care/shared/api'
import { api } from '../../lib/api.ts'
import { BarePage } from '../../app/StatusPages.tsx'
import { homePath, ME_KEY, useLogin, useLogout, useMe } from '../../lib/auth.ts'
import { fieldError, toInlineError } from '../../lib/errors.ts'
import { fieldStatus, focusFirstInvalid, RuleNotice } from '../../ui/index.ts'

/** Where to go after sign-in: the page you were sent away from, if your role can use it. */
function afterLogin(me: Me, from: string | undefined): string {
  if (me.mustChangePassword) return '/change-password'
  const home = homePath(me)
  if (!from || from === '/login') return home
  const isPortalPath = from.startsWith('/portal')
  return isPortalPath === (me.role === 'PASSENGER') ? from : home
}

/**
 * `/login`: one sign-in for staff (username) and passengers (email).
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

const MIN_PASSWORD = 8

/** Saves the new password; the server clears the forced reset and returns the updated account. */
function useChangePassword() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: ChangePasswordBody) => api<Me>('POST', '/api/auth/change-password', body),
    onSuccess: (me) => qc.setQueryData(ME_KEY, me),
  })
}

/**
 * `/change-password`: the forced reset on first sign-in (the only page reachable
 * until it's done) and the voluntary change from the user menu.
 */
export function ChangePasswordPage() {
  const { data: me } = useMe()
  const change = useChangePassword()
  const logout = useLogout()
  const navigate = useNavigate()
  const formRef = useRef<HTMLFormElement>(null)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [checked, setChecked] = useState(false)

  const isForced = me?.mustChangePassword ?? false
  const local = {
    current: !current ? 'Enter your current password.' : undefined,
    next: !next
      ? 'Enter a new password.'
      : next.length < MIN_PASSWORD
        ? `Use at least ${MIN_PASSWORD} characters.`
        : next === current
          ? 'Choose a password different from the current one.'
          : undefined,
    confirm: confirm !== next ? "The passwords don't match." : undefined,
  }
  const errors = {
    current: (checked ? local.current : undefined) ?? fieldError(change.error, 'currentPassword'),
    next: (checked ? local.next : undefined) ?? fieldError(change.error, 'newPassword'),
    confirm: checked ? local.confirm : undefined,
  }
  const inline = toInlineError(change.error)
  const formError = inline && !inline.field ? inline.message : undefined

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setChecked(true)
    if (local.current || local.next || local.confirm) {
      requestAnimationFrame(() => focusFirstInvalid(formRef.current))
      return
    }
    change.mutate(
      { currentPassword: current, newPassword: next },
      { onSuccess: (m) => navigate(homePath(m), { replace: true }) },
    )
  }

  const signOut = () => logout.mutate(undefined, { onSettled: () => navigate('/login', { replace: true }) })

  return (
    <BarePage>
      <VStack gap={2}>
        <Heading level={1}>Change password</Heading>
        <Text color="secondary">
          {isForced
            ? 'Your account has a temporary password. Choose a new one to continue.'
            : `Use at least ${MIN_PASSWORD} characters.`}
        </Text>
      </VStack>
      <VStack as="form" gap={4} onSubmit={submit} ref={formRef}>
        <TextInput
          type="password"
          label={isForced ? 'Temporary password' : 'Current password'}
          description={isForced && me?.role === 'PASSENGER' ? 'Your date of birth as YYYYMMDD, e.g. 19850314.' : undefined}
          value={current}
          onChange={setCurrent}
          autoComplete="current-password"
          hasAutoFocus
          status={fieldStatus(errors.current)}
        />
        <TextInput
          type="password"
          label="New password"
          description={isForced ? `At least ${MIN_PASSWORD} characters.` : undefined}
          value={next}
          onChange={setNext}
          autoComplete="new-password"
          status={fieldStatus(errors.next)}
        />
        <TextInput
          type="password"
          label="Confirm new password"
          value={confirm}
          onChange={setConfirm}
          autoComplete="new-password"
          status={fieldStatus(errors.confirm)}
        />
        {formError && <RuleNotice kind="hard" message={formError} />}
        <Button type="submit" label="Save new password" variant="primary" isLoading={change.isPending} />
        {isForced ? (
          <Button label="Sign out" variant="ghost" isLoading={logout.isPending} onClick={signOut} />
        ) : (
          <Button label="Cancel" variant="ghost" onClick={() => navigate(-1)} />
        )}
      </VStack>
    </BarePage>
  )
}
