import type { Passenger, TripSegment, UserAccount } from '@care/shared/schema'
import type { Port } from '@care/shared/schema'
import type { TripMembership } from '@care/shared/rules'
import type { Db } from '../../data/index.ts'
import type { MockStore } from '../../data/mock/store.ts'

/** One group the passenger belongs to, with what the history table needs. */
export type GroupHistoryRow = {
  groupId: number
  groupName: string
  tripId: number
  tripName: string
  isLead: boolean
  segments: TripSegment[]
}

export type NewPassenger = Omit<Passenger, 'PASSENGER_ID'>
export type NewAccount = Omit<UserAccount, 'ACCOUNT_ID'>

/**
 * Passenger directory + passenger portal accounts (AK_PASSENGER, AK_USER_ACCOUNT,
 * AK_PASSENGER_ACCOUNT). Writes are called inside `db.transaction` by the handlers.
 */
export interface PassengerRepository {
  all(): Promise<Passenger[]>
  get(passengerId: number): Promise<Passenger | null>
  /** Case-insensitive, like the DB's default collation. */
  findByEmail(email: string, exceptId?: number): Promise<Passenger | null>
  /** Compares digits and a leading `+` only, so `+44 7700 900123` matches `+447700900123`. */
  findByPhone(phone: string, exceptId?: number): Promise<Passenger | null>
  insert(row: NewPassenger): Promise<Passenger>
  update(passengerId: number, patch: Partial<NewPassenger>): Promise<Passenger>
  groupHistory(passengerId: number): Promise<GroupHistoryRow[]>
  /** Memberships on a trip, for the R1 hint in search results. */
  membershipsOnTrip(tripId: number): Promise<(TripMembership & { GROUP_NAME: string })[]>
  ports(): Promise<Pick<Port, 'PORT_ID' | 'PORT_NAME'>[]>
  /** The passenger's linked login, or null. */
  account(passengerId: number): Promise<UserAccount | null>
  findAccountByUsername(username: string): Promise<UserAccount | null>
  insertAccount(row: NewAccount, passengerId: number): Promise<UserAccount>
  updateAccount(accountId: number, patch: Partial<Pick<UserAccount, 'USERNAME' | 'IS_ACTIVE'>>): Promise<UserAccount>
}

export function passengerRepository(db: Db): PassengerRepository {
  switch (db.kind) {
    case 'mock':
      return mockPassengerRepository(db.store)
  }
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[^0-9+]/g, '')
}

function mockPassengerRepository(store: MockStore): PassengerRepository {
  // Always read `store.tables` fresh: a rollback replaces the tables object.
  const t = () => store.tables
  const copy = <T extends object>(r: T): T => ({ ...r })

  return {
    async all() {
      return t().AK_PASSENGER.map(copy)
    },
    async get(id) {
      const p = t().AK_PASSENGER.find((r) => r.PASSENGER_ID === id)
      return p ? copy(p) : null
    },
    async findByEmail(email, exceptId) {
      const wanted = email.trim().toLowerCase()
      const p = t().AK_PASSENGER.find((r) => r.EMAIL.toLowerCase() === wanted && r.PASSENGER_ID !== exceptId)
      return p ? copy(p) : null
    },
    async findByPhone(phone, exceptId) {
      const wanted = normalizePhone(phone)
      const p = t().AK_PASSENGER.find((r) => normalizePhone(r.PHONE) === wanted && r.PASSENGER_ID !== exceptId)
      return p ? copy(p) : null
    },
    async insert(row) {
      const p: Passenger = { PASSENGER_ID: store.nextId('AK_PASSENGER'), ...row }
      t().AK_PASSENGER.push(p)
      return copy(p)
    },
    async update(id, patch) {
      const p = t().AK_PASSENGER.find((r) => r.PASSENGER_ID === id)
      if (!p) throw new Error(`Passenger ${id} not found`)
      Object.assign(p, patch)
      return copy(p)
    },
    async groupHistory(id) {
      const tables = t()
      return tables.AK_GROUP_MEMBER.filter((m) => m.PASSENGER_ID === id).flatMap((m) => {
        const group = tables.AK_GUEST_GROUP.find((g) => g.GROUP_ID === m.GROUP_ID)
        const trip = group && tables.AK_TRIP.find((tr) => tr.TRIP_ID === group.TRIP_ID)
        if (!group || !trip) return []
        return [
          {
            groupId: group.GROUP_ID,
            groupName: group.GROUP_NAME,
            tripId: trip.TRIP_ID,
            tripName: trip.TRIP_NAME,
            isLead: m.IS_LEAD === 'T',
            segments: tables.AK_TRIP_SEGMENT.filter((s) => s.TRIP_ID === trip.TRIP_ID).map(copy),
          },
        ]
      })
    },
    async membershipsOnTrip(tripId) {
      const tables = t()
      const groups = tables.AK_GUEST_GROUP.filter((g) => g.TRIP_ID === tripId)
      return tables.AK_GROUP_MEMBER.flatMap((m) => {
        const g = groups.find((x) => x.GROUP_ID === m.GROUP_ID)
        return g ? [{ GROUP_ID: g.GROUP_ID, PASSENGER_ID: m.PASSENGER_ID, TRIP_ID: tripId, GROUP_NAME: g.GROUP_NAME }] : []
      })
    },
    async ports() {
      return t().AK_PORT.map((p) => ({ PORT_ID: p.PORT_ID, PORT_NAME: p.PORT_NAME }))
    },
    async account(passengerId) {
      const tables = t()
      const link = tables.AK_PASSENGER_ACCOUNT.find((r) => r.PASSENGER_ID === passengerId)
      const a = link && tables.AK_USER_ACCOUNT.find((r) => r.ACCOUNT_ID === link.ACCOUNT_ID)
      return a ? copy(a) : null
    },
    async findAccountByUsername(username) {
      const wanted = username.trim().toLowerCase()
      const a = t().AK_USER_ACCOUNT.find((r) => r.USERNAME.toLowerCase() === wanted)
      return a ? copy(a) : null
    },
    async insertAccount(row, passengerId) {
      const a: UserAccount = { ACCOUNT_ID: store.nextId('AK_USER_ACCOUNT'), ...row }
      t().AK_USER_ACCOUNT.push(a)
      t().AK_PASSENGER_ACCOUNT.push({ ACCOUNT_ID: a.ACCOUNT_ID, PASSENGER_ID: passengerId })
      return copy(a)
    },
    async updateAccount(accountId, patch) {
      const a = t().AK_USER_ACCOUNT.find((r) => r.ACCOUNT_ID === accountId)
      if (!a) throw new Error(`Account ${accountId} not found`)
      Object.assign(a, patch)
      return copy(a)
    },
  }
}
