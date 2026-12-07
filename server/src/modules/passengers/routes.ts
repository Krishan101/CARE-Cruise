import bcrypt from 'bcryptjs'
import type { Passenger, UserAccount } from '@care/shared/schema'
import type { PassengerDetail, PortalAccount, TripSummary as ApiTripSummary, UpdatePassengerBody } from '@care/shared/api'
import { ageOn, defaultPassengerPassword, findOtherGroupOnTrip, ruleMessage, RULES, tripSummary } from '@care/shared/rules'
import type { CurrentUser } from '../../core/auth.ts'
import { conflict, notFound, ruleViolation } from '../../core/errors.ts'
import type { Handlers } from '../../core/handler.ts'
import type { DataContext } from '../../data/index.ts'
import { passengerRepository, type NewPassenger, type PassengerRepository } from './repo.ts'

// S7: passenger directory (dedupe on email and phone) and passenger portal accounts (R10).

const pad = (n: number) => String(n).padStart(2, '0')

/** Ship-local "now" as `YYYY-MM-DDTHH:MM:SS` (server clock, no timezone). */
export function nowLocal(d = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

function fullName(p: Pick<Passenger, 'FIRST_NAME' | 'LAST_NAME'>): string {
  return `${p.FIRST_NAME} ${p.LAST_NAME}`
}

function toPassenger(p: Passenger, now: string) {
  return {
    passengerId: p.PASSENGER_ID,
    firstName: p.FIRST_NAME,
    lastName: p.LAST_NAME,
    fullName: fullName(p),
    dateOfBirth: p.DATE_OF_BIRTH,
    age: Math.max(0, ageOn(p.DATE_OF_BIRTH, now)),
    gender: p.GENDER,
    nationality: p.NATIONALITY,
    email: p.EMAIL,
    phone: p.PHONE,
    streetAddress: p.STREET_ADDRESS,
    city: p.CITY,
    state: p.STATE,
    country: p.COUNTRY,
    postalCode: p.POSTAL_CODE,
  }
}

/** Last name, then first name (DESIGN.md §People). */
function byLastName(a: Passenger, b: Passenger): number {
  return a.LAST_NAME.localeCompare(b.LAST_NAME) || a.FIRST_NAME.localeCompare(b.FIRST_NAME) || a.PASSENGER_ID - b.PASSENGER_ID
}

function toPortalAccount(a: UserAccount): PortalAccount {
  return {
    accountId: a.ACCOUNT_ID,
    username: a.USERNAME,
    isActive: a.IS_ACTIVE === 'T',
    mustChangePassword: a.MUST_CHANGE_PASSWORD === 'T',
    createdDate: a.CREATED_DATE,
  }
}

/** R10: the login linked to a passenger must be a PASSENGER account. */
function assertPassengerAccount(a: UserAccount): void {
  if (a.ACCOUNT_TYPE !== 'PASSENGER') {
    throw ruleViolation(RULES.R10_ACCOUNT_TYPE_MISMATCH, ruleMessage(RULES.R10_ACCOUNT_TYPE_MISMATCH, {}))
  }
}

/** The API trip summary (complete itineraries only), with status from today. */
function apiSummary(s: ReturnType<typeof tripSummary>, now: string): ApiTripSummary | null {
  if (s.startPortId == null || s.endPortId == null || !s.startDateTime || !s.endDateTime || s.nights == null) return null
  const status = now < s.startDateTime ? 'UPCOMING' : now > s.endDateTime ? 'COMPLETED' : 'SAILING'
  return {
    startPortId: s.startPortId,
    startPortName: s.startPortName ?? '',
    endPortId: s.endPortId,
    endPortName: s.endPortName ?? '',
    startDateTime: s.startDateTime,
    endDateTime: s.endDateTime,
    nights: s.nights,
    status,
  }
}

async function detail(repo: PassengerRepository, passengerId: number): Promise<PassengerDetail> {
  const p = await repo.get(passengerId)
  if (!p) throw notFound('Passenger not found')
  const now = nowLocal()
  const [history, ports, account] = await Promise.all([repo.groupHistory(passengerId), repo.ports(), repo.account(passengerId)])
  const groups = history
    .map((h) => ({
      groupId: h.groupId,
      groupName: h.groupName,
      tripId: h.tripId,
      tripName: h.tripName,
      tripSummary: apiSummary(tripSummary(h.segments, ports), now),
      isLead: h.isLead,
    }))
    // Most recent trip first; trips without a full itinerary last.
    .sort((a, b) => (b.tripSummary?.startDateTime ?? '').localeCompare(a.tripSummary?.startDateTime ?? ''))
  return { ...toPassenger(p, now), groups, portalAccount: account ? toPortalAccount(account) : null }
}

/** Dedupe: email and phone are unique across passengers. CONFLICT links to the existing record. */
async function assertUnique(repo: PassengerRepository, fields: { email?: string; phone?: string }, exceptId?: number) {
  if (fields.email !== undefined) {
    const other = await repo.findByEmail(fields.email, exceptId)
    if (other) throw conflict(`${fullName(other)} already has this email.`, other.PASSENGER_ID, 'email')
  }
  if (fields.phone !== undefined) {
    const other = await repo.findByPhone(fields.phone, exceptId)
    if (other) throw conflict(`${fullName(other)} already has this phone number.`, other.PASSENGER_ID, 'phone')
  }
}

/** Portal usernames are the email; it must not belong to any other login. */
async function assertUsernameFree(repo: PassengerRepository, email: string, exceptAccountId?: number) {
  const taken = await repo.findAccountByUsername(email)
  if (taken && taken.ACCOUNT_ID !== exceptAccountId) {
    throw conflict('Another login already uses this email as its username.', undefined, 'email')
  }
}

function toRow(body: UpdatePassengerBody): Partial<NewPassenger> {
  const row: Partial<NewPassenger> = {
    FIRST_NAME: body.firstName,
    LAST_NAME: body.lastName,
    DATE_OF_BIRTH: body.dateOfBirth,
    GENDER: body.gender,
    NATIONALITY: body.nationality,
    EMAIL: body.email,
    PHONE: body.phone,
    STREET_ADDRESS: body.streetAddress,
    CITY: body.city,
    STATE: body.state === undefined ? undefined : body.state || null,
    COUNTRY: body.country,
    POSTAL_CODE: body.postalCode === undefined ? undefined : body.postalCode || null,
  }
  return Object.fromEntries(Object.entries(row).filter(([, v]) => v !== undefined)) as Partial<NewPassenger>
}

const repoOf = (data: DataContext) => passengerRepository(data.db)

async function createAccount(data: DataContext, passengerId: number, user: CurrentUser): Promise<PortalAccount> {
  const repo = repoOf(data)
  const p = await repo.get(passengerId)
  if (!p) throw notFound('Passenger not found')
  const hash = await bcrypt.hash(defaultPassengerPassword(p.DATE_OF_BIRTH), 10)
  // AK_USER_ACCOUNT + AK_PASSENGER_ACCOUNT as one unit.
  return data.db.transaction(async () => {
    const existing = await repo.account(passengerId)
    if (existing) throw conflict(`${fullName(p)} already has a portal account.`)
    await assertUsernameFree(repo, p.EMAIL)
    const account = await repo.insertAccount(
      {
        USERNAME: p.EMAIL,
        PASSWORD_HASH: hash,
        IS_ACTIVE: 'T',
        MUST_CHANGE_PASSWORD: 'T',
        CREATED_DATE: nowLocal(),
        CREATED_BY: user.accountId,
        ACCOUNT_TYPE: 'PASSENGER',
      },
      passengerId,
    )
    return toPortalAccount(account)
  })
}

export const handlers: Handlers = {
  'passengers.search': async ({ query, data }) => {
    const repo = repoOf(data)
    const now = nowLocal()
    let rows = await repo.all()
    if (query.email !== undefined || query.phone !== undefined) {
      const [byEmail, byPhone] = await Promise.all([
        query.email !== undefined ? repo.findByEmail(query.email) : null,
        query.phone !== undefined ? repo.findByPhone(query.phone) : null,
      ])
      const ids = new Set([byEmail?.PASSENGER_ID, byPhone?.PASSENGER_ID])
      rows = rows.filter((p) => ids.has(p.PASSENGER_ID))
    }
    if (query.q !== undefined) {
      const needle = query.q.toLowerCase()
      rows = rows.filter((p) => fullName(p).toLowerCase().includes(needle))
    }
    const tripId = query.tripId
    const memberships = tripId !== undefined ? await repo.membershipsOnTrip(tripId) : null
    return rows.sort(byLastName).map((p) => {
      const base = toPassenger(p, now)
      if (!memberships || tripId === undefined) return base
      const m = findOtherGroupOnTrip(p.PASSENGER_ID, tripId, memberships)
      return { ...base, groupOnTrip: m ? { groupId: m.GROUP_ID, groupName: m.GROUP_NAME } : null }
    })
  },

  'passengers.get': ({ params, data }) => detail(repoOf(data), params.passengerId),

  'passengers.create': async ({ body, data }) => {
    const repo = repoOf(data)
    const id = await data.db.transaction(async () => {
      await assertUnique(repo, body)
      const p = await repo.insert(toRow(body) as NewPassenger)
      return p.PASSENGER_ID
    })
    return detail(repo, id)
  },

  'passengers.update': async ({ params, body, data }) => {
    const repo = repoOf(data)
    await data.db.transaction(async () => {
      const current = await repo.get(params.passengerId)
      if (!current) throw notFound('Passenger not found')
      await assertUnique(repo, body, params.passengerId)
      await repo.update(params.passengerId, toRow(body))
      // The portal username is the email (SCHEMA.md): keep them in step, in the same transaction.
      const account = await repo.account(params.passengerId)
      if (account && body.email !== undefined && body.email !== account.USERNAME) {
        assertPassengerAccount(account)
        await assertUsernameFree(repo, body.email, account.ACCOUNT_ID)
        await repo.updateAccount(account.ACCOUNT_ID, { USERNAME: body.email })
      }
    })
    return detail(repo, params.passengerId)
  },

  'passengers.createAccount': ({ params, data, user }) => createAccount(data, params.passengerId, user),

  'passengers.setAccountActive': async ({ params, body, data }) => {
    const repo = repoOf(data)
    if (!(await repo.get(params.passengerId))) throw notFound('Passenger not found')
    return data.db.transaction(async () => {
      const account = await repo.account(params.passengerId)
      if (!account) throw notFound('This passenger has no portal account yet.')
      assertPassengerAccount(account)
      return toPortalAccount(await repo.updateAccount(account.ACCOUNT_ID, { IS_ACTIVE: body.isActive ? 'T' : 'F' }))
    })
  },
}
