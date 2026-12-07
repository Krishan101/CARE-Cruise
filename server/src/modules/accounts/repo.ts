import type { PermissionLevel, StaffAccount, UserAccount } from '@care/shared/schema'
import type { Db } from '../../data/index.ts'
import type { MockStore } from '../../data/mock/store.ts'

/** A STAFF account with its subtype row (null when the row is missing: an R10 mismatch). */
export type StaffRecord = { account: UserAccount; staff: StaffAccount | null }

export type NewStaff = {
  username: string
  passwordHash: string
  firstName: string
  lastName: string
  permissionLevel: PermissionLevel
  createdBy: number
  createdDate: string
}

export type StaffChanges = { permissionLevel?: PermissionLevel; isActive?: boolean }

/** Staff accounts (AK_USER_ACCOUNT with ACCOUNT_TYPE='STAFF' + AK_STAFF_ACCOUNT). */
export interface StaffAccountRepository {
  list(): Promise<StaffRecord[]>
  /** Any account type; null when there is no account with this id. */
  get(accountId: number): Promise<StaffRecord | null>
  /** Inserts the supertype and subtype rows. Call inside `db.transaction`. */
  insert(row: NewStaff): Promise<number>
  /** Call inside `db.transaction`. */
  update(accountId: number, changes: StaffChanges): Promise<void>
}

export function staffAccountRepository(db: Db): StaffAccountRepository {
  switch (db.kind) {
    case 'mock':
      return mockStaffAccountRepository(db.store)
  }
}

function mockStaffAccountRepository(store: MockStore): StaffAccountRepository {
  const record = (account: UserAccount): StaffRecord => ({
    account: { ...account },
    staff: store.tables.AK_STAFF_ACCOUNT.find((s) => s.ACCOUNT_ID === account.ACCOUNT_ID) ?? null,
  })

  return {
    async list() {
      return store.tables.AK_USER_ACCOUNT.filter((a) => a.ACCOUNT_TYPE === 'STAFF').map(record)
    },
    async get(accountId) {
      const account = store.tables.AK_USER_ACCOUNT.find((a) => a.ACCOUNT_ID === accountId)
      return account ? record(account) : null
    },
    async insert(row) {
      const id = store.nextId('AK_USER_ACCOUNT')
      store.tables.AK_USER_ACCOUNT.push({
        ACCOUNT_ID: id,
        USERNAME: row.username,
        PASSWORD_HASH: row.passwordHash,
        IS_ACTIVE: 'T',
        MUST_CHANGE_PASSWORD: 'T',
        CREATED_DATE: row.createdDate,
        CREATED_BY: row.createdBy,
        ACCOUNT_TYPE: 'STAFF',
      })
      store.tables.AK_STAFF_ACCOUNT.push({
        ACCOUNT_ID: id,
        FIRST_NAME: row.firstName,
        LAST_NAME: row.lastName,
        PERMISSION_LEVEL: row.permissionLevel,
      })
      return id
    },
    async update(accountId, changes) {
      const account = store.tables.AK_USER_ACCOUNT.find((a) => a.ACCOUNT_ID === accountId)!
      const staff = store.tables.AK_STAFF_ACCOUNT.find((s) => s.ACCOUNT_ID === accountId)!
      if (changes.isActive !== undefined) account.IS_ACTIVE = changes.isActive ? 'T' : 'F'
      if (changes.permissionLevel !== undefined) staff.PERMISSION_LEVEL = changes.permissionLevel
    },
  }
}
