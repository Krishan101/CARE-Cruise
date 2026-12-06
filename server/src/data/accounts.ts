import type { Passenger, PassengerAccount, StaffAccount, UserAccount } from '@care/shared/schema'
import type { Db } from './db.ts'
import { mockAccountRepository } from './mock/accounts.ts'

/** An account with its subtype row (and the passenger, for passenger accounts). */
export type AccountProfile = {
  account: UserAccount
  staff: StaffAccount | null
  passengerAccount: PassengerAccount | null
  passenger: Passenger | null
}

/** Login accounts (AK_USER_ACCOUNT + AK_STAFF_ACCOUNT / AK_PASSENGER_ACCOUNT). */
export interface AccountRepository {
  /** Case-insensitive, like the DB's default collation. */
  findByUsername(username: string): Promise<UserAccount | null>
  getProfile(accountId: number): Promise<AccountProfile | null>
}

export function accountRepository(db: Db): AccountRepository {
  switch (db.kind) {
    case 'mock':
      return mockAccountRepository(db.store)
  }
}
