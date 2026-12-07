import { useRef, useState } from 'react'
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput'
import { Selector } from '@astryxdesign/core/Selector'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import type { StaffAccount } from '@care/shared/api'
import { MAX_LEN, USERNAME_MIN_LEN, type PermissionLevel } from '@care/shared/schema'
import { fieldError, toInlineError } from '../../lib/errors.ts'
import { fieldStatus, focusFirstInvalid, RuleNotice, SidePanel } from '../../ui/index.ts'
import { useCreateStaffAccount, useUpdateStaffAccount } from './api.ts'
import { isLevel, LEVEL_HELP, LEVEL_OPTIONS } from './levels.ts'

const MIN_PASSWORD = 8

/** "New staff account": creates the login and its staff record; the person sets their own password at first sign-in. */
export function CreateStaffAccountPanel({
  isOpen,
  onClose,
  onCreated,
}: {
  isOpen: boolean
  onClose: () => void
  onCreated: (account: StaffAccount) => void
}) {
  const create = useCreateStaffAccount()
  const fieldsRef = useRef<HTMLDivElement>(null)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [username, setUsername] = useState('')
  const [level, setLevel] = useState<PermissionLevel>('BOOKINGS_ONLY')
  const [password, setPassword] = useState('')
  const [checked, setChecked] = useState(false)

  const local = {
    firstName: !firstName.trim()
      ? 'Enter a first name.'
      : firstName.trim().length > MAX_LEN['AK_STAFF_ACCOUNT.FIRST_NAME']
        ? `Use at most ${MAX_LEN['AK_STAFF_ACCOUNT.FIRST_NAME']} characters.`
        : undefined,
    lastName: !lastName.trim()
      ? 'Enter a last name.'
      : lastName.trim().length > MAX_LEN['AK_STAFF_ACCOUNT.LAST_NAME']
        ? `Use at most ${MAX_LEN['AK_STAFF_ACCOUNT.LAST_NAME']} characters.`
        : undefined,
    username:
      username.trim().length < USERNAME_MIN_LEN
        ? `Use at least ${USERNAME_MIN_LEN} characters.`
        : username.trim().length > MAX_LEN['AK_USER_ACCOUNT.USERNAME']
          ? `Use at most ${MAX_LEN['AK_USER_ACCOUNT.USERNAME']} characters.`
          : undefined,
    initialPassword: password.length < MIN_PASSWORD ? `Use at least ${MIN_PASSWORD} characters.` : undefined,
  }
  const error = (field: keyof typeof local) => (checked ? local[field] : undefined) ?? fieldError(create.error, field)
  const inline = toInlineError(create.error)
  const formError = inline && !inline.field ? inline.message : undefined
  const isDirty = Boolean(firstName || lastName || username || password)

  const submit = () => {
    setChecked(true)
    if (Object.values(local).some(Boolean)) {
      requestAnimationFrame(() => focusFirstInvalid(fieldsRef.current))
      return
    }
    create.mutate(
      {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        username: username.trim(),
        permissionLevel: level,
        initialPassword: password,
      },
      { onSuccess: onCreated },
    )
  }

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title="New staff account"
      isDirty={isDirty}
      primary={{ label: 'Create account', onSubmit: submit, isLoading: create.isPending }}
    >
      <Text color="secondary">
        The person signs in with the username and temporary password, then chooses their own password.
      </Text>
      <VStack gap={4} ref={fieldsRef}>
      <TextInput label="First name" value={firstName} onChange={setFirstName} hasAutoFocus status={fieldStatus(error('firstName'))} />
      <TextInput label="Last name" value={lastName} onChange={setLastName} status={fieldStatus(error('lastName'))} />
      <TextInput
        label="Username"
        description="Used to sign in. Letters, numbers and dots work well, for example jo.ortiz."
        value={username}
        onChange={setUsername}
        autoComplete="off"
        status={fieldStatus(error('username'))}
      />
      <Selector
        label="Access level"
        description={LEVEL_HELP[level]}
        options={LEVEL_OPTIONS}
        value={level}
        onChange={(v) => isLevel(v) && setLevel(v)}
      />
      <TextInput
        type="password"
        label="Temporary password"
        description={`At least ${MIN_PASSWORD} characters. Share it with the person directly.`}
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        status={fieldStatus(error('initialPassword'))}
      />
      </VStack>
      {formError && <RuleNotice kind="hard" message={formError} />}
    </SidePanel>
  )
}

/** "Edit Jo Ortiz": change the access level, activate or deactivate. Your own account is read-only here. */
export function EditStaffAccountPanel({
  account,
  isSelf,
  isOpen,
  onClose,
  onSaved,
}: {
  account: StaffAccount
  isSelf: boolean
  isOpen: boolean
  onClose: () => void
  onSaved: (account: StaffAccount) => void
}) {
  const update = useUpdateStaffAccount()
  const [level, setLevel] = useState<PermissionLevel>(account.permissionLevel)
  const [isActive, setIsActive] = useState(account.isActive)

  const changes = {
    ...(level !== account.permissionLevel && { permissionLevel: level }),
    ...(isActive !== account.isActive && { isActive }),
  }
  const isDirty = Object.keys(changes).length > 0
  const inline = toInlineError(update.error)
  const formError = inline && !inline.field ? inline.message : undefined

  const submit = () => update.mutate({ accountId: account.accountId, ...changes }, { onSuccess: onSaved })

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title={`Edit ${account.firstName} ${account.lastName}`}
      subtitle={account.username}
      isDirty={isDirty}
      primary={{ label: 'Save changes', onSubmit: submit, isLoading: update.isPending, isDisabled: isSelf || !isDirty }}
    >
      <Selector
        label="Access level"
        description={isSelf ? undefined : LEVEL_HELP[level]}
        options={LEVEL_OPTIONS}
        value={level}
        onChange={(v) => isLevel(v) && setLevel(v)}
        isDisabled={isSelf}
        status={fieldStatus(fieldError(update.error, 'permissionLevel'))}
      />
      <CheckboxInput
        label="Account active"
        description={
          isSelf
            ? undefined
            : isActive
              ? 'The person can sign in.'
              : "The person can't sign in. Any open session ends when you save."
        }
        value={isActive}
        onChange={setIsActive}
        isDisabled={isSelf}
        status={fieldStatus(fieldError(update.error, 'isActive'))}
      />
      {isSelf && (
        <RuleNotice kind="hard" message="You can't change your own access level or deactivate your own account. Ask another admin." />
      )}
      {formError && <RuleNotice kind="hard" message={formError} />}
    </SidePanel>
  )
}
