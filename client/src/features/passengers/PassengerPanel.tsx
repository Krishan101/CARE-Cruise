import { useRef, useState } from 'react'
import type { ISODateString } from '@astryxdesign/core/Calendar'
import { DateInput } from '@astryxdesign/core/DateInput'
import { Link } from '@astryxdesign/core/Link'
import { Selector } from '@astryxdesign/core/Selector'
import { VStack } from '@astryxdesign/core/Stack'
import { TextInput } from '@astryxdesign/core/TextInput'
import { createPassengerBodySchema } from '@care/shared/api'
import type { CreatePassengerBody, PassengerDetail, UpdatePassengerBody } from '@care/shared/api'
import { ageOn } from '@care/shared/rules'
import { GENDERS, type Gender } from '@care/shared/schema'
import { isApiError } from '../../lib/api.ts'
import { toInlineError } from '../../lib/errors.ts'
import { fieldStatus, focusFirstInvalid, optionalLabel, RuleNotice, SidePanel } from '../../ui/index.ts'
import { useCreatePassenger, useDuplicate, useUpdatePassenger } from './api.ts'
import { GENDER_LABELS, todayIso } from './format.ts'

type Draft = {
  firstName: string
  lastName: string
  dateOfBirth: string
  gender: Gender | ''
  nationality: string
  email: string
  phone: string
  streetAddress: string
  city: string
  state: string
  country: string
  postalCode: string
}
type Key = keyof Draft

const EMPTY: Draft = {
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  gender: '',
  nationality: '',
  email: '',
  phone: '',
  streetAddress: '',
  city: '',
  state: '',
  country: '',
  postalCode: '',
}

const LABELS: Record<Key, string> = {
  firstName: 'First name',
  lastName: 'Last name',
  dateOfBirth: 'Date of birth',
  gender: 'Gender',
  nationality: 'Nationality',
  email: 'Email',
  phone: 'Phone',
  streetAddress: 'Street address',
  city: 'City',
  state: 'State or region',
  country: 'Country',
  postalCode: 'Postal code',
}

const OPTIONAL = new Set<Key>(['state', 'postalCode'])
const KEYS = Object.keys(EMPTY) as Key[]

function fromPassenger(p: PassengerDetail): Draft {
  return {
    firstName: p.firstName,
    lastName: p.lastName,
    dateOfBirth: p.dateOfBirth,
    gender: p.gender,
    nationality: p.nationality,
    email: p.email,
    phone: p.phone,
    streetAddress: p.streetAddress,
    city: p.city,
    state: p.state ?? '',
    country: p.country,
    postalCode: p.postalCode ?? '',
  }
}

function toBody(d: Draft) {
  return { ...d, state: d.state.trim() || null, postalCode: d.postalCode.trim() || null }
}

/** One message per field: "Enter …" when a required field is empty, else the shared schema's message. */
function validate(d: Draft): Partial<Record<Key, string>> {
  const errors: Partial<Record<Key, string>> = {}
  for (const k of KEYS) {
    if (!OPTIONAL.has(k) && !d[k].trim()) errors[k] = k === 'gender' ? 'Choose a gender.' : `Enter the ${LABELS[k].toLowerCase()}.`
  }
  const parsed = createPassengerBodySchema.safeParse(toBody(d))
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const k = issue.path[0] as Key
      if (k && !errors[k]) errors[k] = issue.message.endsWith('.') ? issue.message : `${issue.message}.`
    }
  }
  if (!errors.dateOfBirth && d.dateOfBirth > todayIso()) errors.dateOfBirth = 'The date of birth is in the future.'
  return errors
}

/** Duplicate notice under the email or phone field, linking to the existing record. */
function DuplicateNotice({ name, id, what }: { name: string; id: number; what: string }) {
  return (
    <VStack gap={1}>
      <RuleNotice kind="hard" message={`${name} already has this ${what}.`} />
      <Link href={`/passengers/${id}`} type="supporting">
        Open {name}
      </Link>
    </VStack>
  )
}

/**
 * "New passenger" and "Edit passenger" side panel. Email and phone must be unique:
 * a match is shown as you type (and the save is blocked) with a link to the existing record.
 * B4: email and phone are required for every passenger, children included, as the schema is today.
 */
export function PassengerPanel({
  isOpen,
  onClose,
  passenger,
  initial,
  onCreated,
}: {
  isOpen: boolean
  onClose: () => void
  /** Edit this passenger; omit to create. */
  passenger?: PassengerDetail
  /** Prefill for a new passenger (e.g. the email that found nothing). */
  initial?: Partial<Draft>
  onCreated?: (p: PassengerDetail) => void
}) {
  // Remount the form on each open so it starts from the record (or blank).
  return (
    <SidePanelForm
      key={isOpen ? 'open' : 'closed'}
      isOpen={isOpen}
      onClose={onClose}
      passenger={passenger}
      initial={initial}
      onCreated={onCreated}
    />
  )
}

function SidePanelForm({
  isOpen,
  onClose,
  passenger,
  initial,
  onCreated,
}: {
  isOpen: boolean
  onClose: () => void
  passenger?: PassengerDetail
  initial?: Partial<Draft>
  onCreated?: (p: PassengerDetail) => void
}) {
  const start = passenger ? fromPassenger(passenger) : { ...EMPTY, ...initial }
  const [draft, setDraft] = useState<Draft>(start)
  const [checked, setChecked] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const create = useCreatePassenger()
  const update = useUpdatePassenger(passenger?.passengerId ?? 0)
  const mutation = passenger ? update : create

  const changed = KEYS.filter((k) => draft[k].trim() !== start[k].trim())
  const isDirty = changed.length > 0
  const local = validate(draft)
  const dupEmail = useDuplicate('email', draft.email, passenger?.passengerId)
  const dupPhone = useDuplicate('phone', draft.phone, passenger?.passengerId)

  const server = toInlineError(mutation.error)
  const conflictId = isApiError(mutation.error) ? mutation.error.existingId : undefined
  const errorFor = (k: Key) => (checked ? local[k] : undefined) ?? (server?.field === k && conflictId === undefined ? server.message : undefined)
  const formError = server && (!server.field || !KEYS.includes(server.field as Key)) ? server.message : undefined

  const set = (k: Key) => (v: string | null | undefined) => {
    mutation.reset()
    setDraft((d) => ({ ...d, [k]: v ?? '' }))
  }

  const save = () => {
    setChecked(true)
    if (Object.keys(local).length > 0) {
      requestAnimationFrame(() => focusFirstInvalid(rootRef.current?.closest('form') ?? null))
      return
    }
    const body = toBody(draft)
    if (passenger) {
      const patch = Object.fromEntries(changed.map((k) => [k, body[k]])) as UpdatePassengerBody
      update.mutate(patch, { onSuccess: onClose })
    } else {
      create.mutate(body as CreatePassengerBody, { onSuccess: (p) => onCreated?.(p) })
    }
  }

  const blocked = dupEmail !== null || dupPhone !== null
  const emailChangesLogin = passenger?.portalAccount != null && draft.email.trim().toLowerCase() !== passenger.email.toLowerCase()
  const age = draft.dateOfBirth && !local.dateOfBirth ? ageOn(draft.dateOfBirth, todayIso()) : null

  const text = (k: Key, extra?: { description?: string; type?: 'email' | 'tel'; autoFocus?: boolean }) => (
    <TextInput
      label={optionalLabel(LABELS[k], OPTIONAL.has(k))}
      value={draft[k]}
      onChange={set(k)}
      type={extra?.type}
      description={extra?.description}
      status={fieldStatus(errorFor(k))}
      data-autofocus={extra?.autoFocus || undefined}
    />
  )

  const conflictNotice = (field: 'email' | 'phone') =>
    conflictId !== undefined && server?.field === field ? (
      <VStack gap={1}>
        <RuleNotice kind="hard" message={server.message} />
        <Link href={`/passengers/${conflictId}`} type="supporting">
          Open the existing passenger
        </Link>
      </VStack>
    ) : null

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title={passenger ? `Edit ${passenger.fullName}` : 'New passenger'}
      isDirty={isDirty}
      primary={{
        label: passenger ? 'Save passenger' : 'Create passenger',
        onSubmit: save,
        isLoading: mutation.isPending,
        isDisabled: blocked || (passenger !== undefined && !isDirty),
      }}
    >
      <VStack gap={4} ref={rootRef}>
        {text('firstName', { autoFocus: true })}
        {text('lastName')}
        <DateInput
          label={LABELS.dateOfBirth}
          value={(draft.dateOfBirth || undefined) as ISODateString | undefined}
          onChange={set('dateOfBirth')}
          max={todayIso() as ISODateString}
          format="date"
          description={age !== null ? `Age ${age}` : undefined}
          status={fieldStatus(errorFor('dateOfBirth'))}
        />
        <Selector
          label={LABELS.gender}
          placeholder="Choose"
          value={draft.gender || undefined}
          onChange={set('gender')}
          options={GENDERS.map((g) => ({ value: g, label: GENDER_LABELS[g] }))}
          status={fieldStatus(errorFor('gender'))}
        />
        {text('nationality')}
        <VStack gap={1}>
          {text('email', {
            type: 'email',
            description: 'Required for every passenger. Also the portal username.',
          })}
          {dupEmail && <DuplicateNotice name={dupEmail.fullName} id={dupEmail.passengerId} what="email" />}
          {!dupEmail && conflictNotice('email')}
          {emailChangesLogin && !dupEmail && (
            <RuleNotice kind="soft" message="This passenger has a portal account. Their username changes to the new email." />
          )}
        </VStack>
        <VStack gap={1}>
          {text('phone', { type: 'tel', description: 'Required for every passenger. Include the country code.' })}
          {dupPhone && <DuplicateNotice name={dupPhone.fullName} id={dupPhone.passengerId} what="phone number" />}
          {!dupPhone && conflictNotice('phone')}
        </VStack>
        {text('streetAddress')}
        {text('city')}
        {text('state')}
        {text('postalCode')}
        {text('country')}
        {formError && <RuleNotice kind="hard" message={formError} />}
      </VStack>
    </SidePanel>
  )
}
