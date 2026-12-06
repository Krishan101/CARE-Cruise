import type { AccountRepository } from '../accounts.ts'
import type { MockStore } from './store.ts'

export function mockAccountRepository(store: MockStore): AccountRepository {
  return {
    async findByUsername(username) {
      const wanted = username.toLowerCase()
      return store.tables.AK_USER_ACCOUNT.find((a) => a.USERNAME.toLowerCase() === wanted) ?? null
    },
    async getProfile(accountId) {
      const t = store.tables
      const account = t.AK_USER_ACCOUNT.find((a) => a.ACCOUNT_ID === accountId)
      if (!account) return null
      const staff = t.AK_STAFF_ACCOUNT.find((s) => s.ACCOUNT_ID === accountId) ?? null
      const passengerAccount = t.AK_PASSENGER_ACCOUNT.find((p) => p.ACCOUNT_ID === accountId) ?? null
      const passenger = passengerAccount
        ? (t.AK_PASSENGER.find((p) => p.PASSENGER_ID === passengerAccount.PASSENGER_ID) ?? null)
        : null
      return { account: { ...account }, staff, passengerAccount, passenger }
    },
  }
}
